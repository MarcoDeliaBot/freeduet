import { describe, expect, test } from "bun:test";
import { ephemeralRange, freePort } from "./free-port";

const hold = (hostname: string) =>
  Bun.serve({ hostname, port: 0, fetch: () => new Response() });

describe("a port for a server a test starts later", () => {
  test("is not one the kernel gives to others in the meantime", async () => {
    const [first, last] = ephemeralRange();
    const ports = new Set<number>();
    for (let i = 0; i < 50; i += 1) ports.add(await freePort());
    expect(ports.size).toBe(50);
    for (const port of ports) expect(port < first || port > last).toBeTrue();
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
