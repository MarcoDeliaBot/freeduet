import { describe, expect, test } from "bun:test";
import { ephemeralRange, freePort, portSpan } from "./free-port";

const hold = (hostname: string) =>
  Bun.serve({ hostname, port: 0, fetch: () => new Response() });

describe("a port for a server a test starts later", () => {
  test("is not one the kernel gives to others in the meantime", async () => {
    const [first, last] = ephemeralRange();
    const ports = new Set<number>();
    for (let i = 0; i < 50; i += 1) ports.add(await freePort());
    expect(ports.size).toBe(50);
    const [from, to] = portSpan([first, last]);
    // A machine whose range takes every number leaves none outside it.
    if (to < first || from > last)
      for (const port of ports) expect(port < first || port > last).toBeTrue();
  });

  test.each([
    [32_768, 60_999, 20_000, 32_767],
    [1024, 50_000, 50_001, 65_535],
    [1024, 65_535, 20_000, 65_535],
    [1024, 65_534, 20_000, 65_535],
    [1024, 64_536, 20_000, 65_535],
    [1024, 64_535, 64_536, 65_535],
  ])("with the range %i-%i it is drawn from %i-%i", (first, last, from, to) => {
    expect(portSpan([first, last])).toEqual([from, to]);
  });

  test.each(["127.0.0.1", "0.0.0.0"])(
    "skips one that is taken on %s",
    async (hostname) => {
      const taken = hold(hostname);
      const free = hold("127.0.0.1");
      const port = free.port as number;
      await free.stop(true);
      try {
        const offered = [taken.port as number, port];
        const next = () => offered.shift() as number;
        expect(await freePort(new Set(), next)).toBe(port);
      } finally {
        await taken.stop(true);
      }
    },
  );
});
