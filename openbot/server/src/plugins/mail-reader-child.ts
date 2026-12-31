/**
 * The process that reads a mail's HTML for the server (D465), started by mail-read.ts.
 *
 * A mail is anybody's, and one long step of reading it cannot be interrupted from inside. Out here
 * the server can kill it and go on. One request per line on standard input, one answer per line on
 * standard output, and it ends when its input closes. It holds the mail reader and nothing else, and
 * writes the mail nowhere but to its answer.
 */
import { cutAt } from "../well-formed";
import { mailText, readHtml } from "./mail-text";
import type { ReaderRequest } from "./mail-read";

const SHOWN_CHARS = 2_000;

const say = (message: unknown) =>
  process.stdout.write(`${JSON.stringify(message)}\n`);

function answer(line: string): void {
  const request = JSON.parse(line) as ReaderRequest & { id: number };
  if (request.op === "mail") {
    const result = mailText(request.parts, request.limit, request.cutMarker);
    say({ id: request.id, result });
    return;
  }
  // A snippet is short; what is hidden is not asked for.
  const { shown, cut } = readHtml(request.html);
  say({
    id: request.id,
    result: { shown: cutAt(shown, SHOWN_CHARS).toWellFormed(), cut },
  });
}

say({ ready: true });
const decoder = new TextDecoder();
let pieces: string[] = [];
for await (const chunk of Bun.stdin.stream()) {
  const text = decoder.decode(chunk, { stream: true });
  let from = 0;
  for (let at = text.indexOf("\n"); at >= 0; at = text.indexOf("\n", from)) {
    pieces.push(text.slice(from, at));
    from = at + 1;
    answer(pieces.join(""));
    pieces = [];
  }
  pieces.push(text.slice(from));
}
process.exit(0);
