/**
 * Keep the computer's own secret away from the shell a Bot runs (D301, upstream OpenBot 1.2.3).
 *
 * `environmentForCommand` (shell.ts) already gives a command an allow list, so `env` does not print
 * `COMPUTER_TOKEN`. That was not the whole door: a command runs as the same user as this process, and
 * on Linux `/proc/<pid>/environ` of a same-user process is readable unless the process is not
 * dumpable. `cat /proc/$PPID/environ` therefore returned the token, and with it a Bot could call the
 * computer directly, past the server's approvals and audit trail. Measured on 4 December 2026 as a
 * non-root user: readable before `prctl(PR_SET_DUMPABLE, 0)`, "Permission denied" after.
 *
 * Two steps. The token leaves `process.env`, so a browser or other child this process starts does not
 * inherit it either. And the process is made not dumpable, which Linux resets to dumpable only in a
 * program that is exec'd, so the commands themselves still run normally.
 *
 * Limit: as root with CAP_SYS_PTRACE (a container run with that capability added, or a bare root
 * session) `/proc/<pid>/environ` is readable whatever this does. The image drops that capability by
 * default.
 */
import { dlopen, FFIType } from "bun:ffi";

const PR_SET_DUMPABLE = 4;
const PR_GET_DUMPABLE = 3;

type Prctl = (option: number, arg: number) => number;

function libcPrctl(): Prctl {
  const { symbols } = dlopen("libc.so.6", {
    prctl: {
      args: [FFIType.i32, FFIType.u64, FFIType.u64, FFIType.u64, FFIType.u64],
      returns: FFIType.i32,
    },
  });
  return (option, arg) => symbols.prctl(option, arg, 0, 0, 0);
}

export type HardeningResult =
  | { closed: true }
  | { closed: false; reason: string };

export function closeProcessToChildren(
  env: NodeJS.ProcessEnv = process.env,
  options: { platform?: NodeJS.Platform; prctl?: Prctl } = {},
): HardeningResult {
  delete env.COMPUTER_TOKEN;
  const platform = options.platform ?? process.platform;
  // Only Linux has `/proc/<pid>/environ` as a door; elsewhere there is nothing to close.
  if (platform !== "linux") return { closed: true };
  try {
    const prctl = options.prctl ?? libcPrctl();
    if (prctl(PR_SET_DUMPABLE, 0) !== 0) {
      return { closed: false, reason: "prctl(PR_SET_DUMPABLE) failed" };
    }
    if (prctl(PR_GET_DUMPABLE, 0) !== 0) {
      return { closed: false, reason: "the process is still dumpable" };
    }
    return { closed: true };
  } catch (error) {
    return { closed: false, reason: String(error) };
  }
}
