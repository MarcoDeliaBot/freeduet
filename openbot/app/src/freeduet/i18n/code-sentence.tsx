import type { ReactNode } from "react";
import type { MessageId } from "./catalogs";
import type { T } from "./provider";

/*
 * The marks a code value leaves in the translated text: two private-use characters, which no catalogue holds, so a
 * translator can move a mark within a sentence but cannot type one by mistake. They are made at run time, so the
 * source stays plain ASCII.
 */
const OPEN = String.fromCharCode(0xe000);
const CLOSE = String.fromCharCode(0xe001);
const MARK = new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g");

/**
 * A catalogue sentence that holds some code, such as `/find-a-document` or `/` (D271). The sentence stays one
 * catalogue key with `{name}` placeholders, so each language can put its words in its own order. Each
 * placeholder named in `code` is filled with a mark, and each mark is drawn as a `<code>` element, so the code
 * is never translated and never reordered.
 */
export function codeSentence(
  t: T,
  id: MessageId,
  code: Readonly<Record<string, string>>,
): ReactNode[] {
  const names = Object.keys(code);
  const params: Record<string, string> = {};
  names.forEach((name, number) => {
    params[name] = `${OPEN}${number}${CLOSE}`;
  });
  const sentence = t(id, params);
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of sentence.matchAll(MARK)) {
    // The key is where the mark sits in the translated sentence: unique for each mark, and not an index.
    const at = match.index;
    nodes.push(sentence.slice(last, at));
    const name = names[Number(match[1])];
    nodes.push(<code key={at}>{name === undefined ? "" : code[name]}</code>);
    last = at + match[0].length;
  }
  nodes.push(sentence.slice(last));
  return nodes;
}
