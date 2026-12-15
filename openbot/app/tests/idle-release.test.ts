import { describe, expect, test } from "bun:test";
import { createIdleRelease } from "../src/lib/channels/follow-turn";

/**
 * D364: a conversation held busy only by an open connection is let go when the server says no run is there.
 * Seen on 14 December 2026: every new message to an idle member stayed "Queued" and a reload lost it.
 */
describe("letting go of a hold the server has no run for", () => {
  const answering = (...answers: (string | null | undefined)[]) => {
    let released = 0;
    const idle = createIdleRelease({
      probe: async () => answers.shift(),
      release: () => {
        released += 1;
      },
    });
    return { idle, released: () => released };
  };

  test("two 'no run' answers in a row release it, once", async () => {
    const { idle, released } = answering(null, null, null);
    expect(await idle.tick()).toBe(false);
    expect(released()).toBe(0);
    expect(await idle.tick()).toBe(true);
    expect(released()).toBe(1);
    // The count starts again after a release.
    expect(await idle.tick()).toBe(false);
    expect(released()).toBe(1);
  });

  test("a run that is there starts the count again", async () => {
    const { idle, released } = answering(null, "run-1", null, null);
    await idle.tick();
    await idle.tick();
    await idle.tick();
    expect(released()).toBe(0);
    await idle.tick();
    expect(released()).toBe(1);
  });

  test("a server that cannot say never releases anything", async () => {
    const { idle, released } = answering(
      undefined,
      undefined,
      undefined,
      undefined,
    );
    for (let tick = 0; tick < 4; tick += 1) await idle.tick();
    expect(released()).toBe(0);
  });
});
