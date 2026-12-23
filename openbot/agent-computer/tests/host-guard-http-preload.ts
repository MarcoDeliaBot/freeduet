/** Test-only ownership proof and bind diagnostics, without changing the real entry point. */
import { writeFileSync } from "node:fs";

const nonce = process.env.HOST_GUARD_TEST_NONCE;
const bindFailure = process.env.HOST_GUARD_TEST_BIND_FAILURE;
if (!nonce || !bindFailure)
  throw new Error("Missing host-guard test startup settings.");

Bun.serve = new Proxy(Bun.serve, {
  apply(serve, receiver, [options]) {
    // Leave unrelated listeners alone; only the computer's selected port is ours.
    if (String(options.port) !== process.env.PORT)
      return Reflect.apply(serve, receiver, [options]);
    const originalFetch = options.fetch;
    try {
      return Reflect.apply(serve, receiver, [
        {
          ...options,
          async fetch(request: Request, ...rest: unknown[]) {
            const answer = await Reflect.apply(originalFetch, this, [
              request,
              ...rest,
            ]);
            // A request with no usable Host has no absolute URL: the suite sends those on purpose,
            // so the URL is compared as text and never parsed here.
            if (
              !request.url.endsWith("/health") ||
              !(answer instanceof Response)
            )
              return answer;
            const marked = new Response(answer.body, answer);
            marked.headers.set("x-host-guard-test-child", nonce);
            return marked;
          },
        },
      ]);
    } catch (error) {
      // Classify the actual bind error, never a coincidental word in a crash's stderr.
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "EADDRINUSE"
      )
        writeFileSync(bindFailure, "EADDRINUSE");
      throw error;
    }
  },
});
