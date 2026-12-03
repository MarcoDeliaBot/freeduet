import { expect, test } from "bun:test";
import { closeProcessToChildren } from "../src/process-hardening";

test("the token leaves the environment and the process stops being dumpable (real prctl, in a child)", async () => {
  const script = `
    import { dlopen, FFIType } from "bun:ffi";
    import { closeProcessToChildren } from ${JSON.stringify(
      new URL("../src/process-hardening.ts", import.meta.url).pathname,
    )};
    const { symbols } = dlopen("libc.so.6", { prctl: { args: [FFIType.i32, FFIType.u64, FFIType.u64, FFIType.u64, FFIType.u64], returns: FFIType.i32 } });
    const before = symbols.prctl(3, 0, 0, 0, 0);
    const result = closeProcessToChildren();
    console.log(JSON.stringify({ before, after: symbols.prctl(3, 0, 0, 0, 0), result, token: process.env.COMPUTER_TOKEN ?? null }));
  `;
  const child = Bun.spawn([process.execPath, "-e", script], {
    env: { PATH: process.env.PATH ?? "", COMPUTER_TOKEN: "fixture-token" },
    stdout: "pipe",
    stderr: "pipe",
  });
  const out = await new Response(child.stdout).text();
  await child.exited;
  if (process.platform !== "linux") return;
  expect(JSON.parse(out.trim().split("\n").pop() ?? "{}")).toEqual({
    before: 1,
    after: 0,
    result: { closed: true },
    token: null,
  });
});

test("a computer that cannot close its process says so, on Linux only", () => {
  const env = { COMPUTER_TOKEN: "t" };
  const refused = closeProcessToChildren(env, {
    platform: "linux",
    prctl: () => -1,
  });
  expect(refused.closed).toBe(false);
  expect(env).not.toHaveProperty("COMPUTER_TOKEN");
  expect(closeProcessToChildren({}, { platform: "darwin" }).closed).toBe(true);
  expect(
    closeProcessToChildren(
      {},
      { platform: "linux", prctl: (o) => (o === 3 ? 1 : 0) },
    ).closed,
  ).toBe(false);
});
