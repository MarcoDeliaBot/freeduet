import { describe, expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import type { request as httpRequest } from "node:http";
import { serverIsUp } from "../src/freeduet/vault-rekey-command";

/**
 * D474: the question "is the server running?" has a deadline of its own. A connect that never completes
 * raises no `timeout` under Bun, so only a timer ends it. No socket is opened here.
 */
describe("asking whether the server answers", () => {
  test("a connect that never completes is destroyed at the deadline, and means no", async () => {
    const asked: string[] = [];
    let destroyed = 0;
    const request = ((options: { host: string }) => {
      asked.push(options.host);
      return Object.assign(new EventEmitter(), {
        end() {},
        destroy() {
          destroyed += 1;
        },
      });
    }) as unknown as typeof httpRequest;

    const started = performance.now();
    expect(await serverIsUp(9, { request, deadlineMs: 40 })).toBe(false);
    expect(performance.now() - started).toBeLessThan(2000);
    expect(asked).toEqual(["127.0.0.1", "::1"]);
    expect(destroyed).toBe(2);
  });
});
