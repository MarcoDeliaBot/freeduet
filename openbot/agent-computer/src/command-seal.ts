/**
 * A computer that runs no commands, so that a saved password can be typed on it with no card (D481,
 * docs/M1_PLAN.md section 412).
 *
 * THE MARK LIVES WHERE THE PASSWORD GOES. The seal is a file at the root of the profiles folder, the volume
 * that holds the browser profile a password is typed into. While it is there this process runs no command and
 * renders no page. It is removed only after the profiles beside it have been deleted, so there is no order of
 * calls, and no crash between two of them, that leaves commands on beside a profile that received a password.
 * A reset that removes the volume removes both together.
 *
 * SEALED ONLY BEFORE THE FIRST COMMAND. A command may leave a process behind, or change a program in the
 * container, and neither can be seen from here. So a computer that has run one since it started is refused:
 * the server removes the container first and seals the new one.
 *
 * ONLY WHO SEALED IT OPENS IT. The server gives a key when it seals; only its hash is written. Another caller
 * holding this computer's token cannot lift the seal.
 *
 * ONLY A MEMBER'S OWN CONTAINER. A computer shared by several members (no `COMPUTER_BOT_ID`) and a browser on
 * the person's own machine are refused.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { readdir, rm } from "node:fs/promises";
import { join } from "node:path";

export const SEAL_FILE = ".commands-off";

/** What a command and a page render answer on a sealed computer. The member repeats it to the person. */
export const SEALED_REFUSAL =
  "Commands are switched off on this computer, because the person switched on typing a saved password with no card for this member. Do not try another command. The person can switch it off in Settings, Passwords.";

export type SealResult = { ok: true } | { ok: false; error: string };

export type CommandSeal = ReturnType<typeof createCommandSeal>;

const hashOf = (key: string) => createHash("sha256").update(key).digest("hex");

export function createCommandSeal(options: {
  profilesDirectory: string;
  /** This computer is one member's own container. */
  ownContainer: boolean;
  /** Close every browser before the profiles are deleted. */
  closeBrowsers: () => Promise<void>;
}) {
  const file = join(options.profilesDirectory, SEAL_FILE);
  let commandRan = false;

  /** The stored hash, or undefined with no seal. A mark that cannot be read counts as sealed. */
  function stored(): string | undefined {
    try {
      return readFileSync(file, "utf8").trim();
    } catch (error) {
      return (error as NodeJS.ErrnoException).code === "ENOENT"
        ? undefined
        : "";
    }
  }

  async function wipeProfiles(): Promise<void> {
    await options.closeBrowsers();
    const names = await readdir(options.profilesDirectory);
    await Promise.all(
      names
        .filter((name) => name !== SEAL_FILE)
        .map((name) =>
          rm(join(options.profilesDirectory, name), {
            recursive: true,
            force: true,
          }),
        ),
    );
  }

  return {
    /** Whether commands and renders are refused. Read from disk every time. */
    sealed: () => stored() !== undefined,
    /** Whether this computer is sealed with this key. */
    holds: (key: string) => stored() === hashOf(key),
    /** Called before every command, in the same tick as the check of `sealed`. */
    noteCommand() {
      commandRan = true;
    },
    status: () => ({
      supported: options.ownContainer,
      sealed: stored() !== undefined,
    }),
    async seal(key: string): Promise<SealResult> {
      if (!options.ownContainer)
        return {
          ok: false,
          error:
            "Only a member's own container can have its commands switched off.",
        };
      const current = stored();
      if (current !== undefined && current !== hashOf(key))
        return { ok: false, error: "This computer is already sealed." };
      if (current === undefined) {
        if (commandRan)
          return {
            ok: false,
            error:
              "A command has already run on this computer. Reset it before switching commands off.",
          };
        // The mark first, so no command starts while the profiles are being deleted.
        writeFileSync(file, hashOf(key), { mode: 0o600 });
      }
      await wipeProfiles();
      return { ok: true };
    },
    async unseal(key: string): Promise<SealResult> {
      const current = stored();
      if (current === undefined) return { ok: true };
      if (current !== hashOf(key))
        return {
          ok: false,
          error: "This computer was sealed with another key.",
        };
      // The profiles first and the mark last: a crash between the two leaves commands off.
      await wipeProfiles();
      await rm(file, { force: true });
      return { ok: true };
    },
  };
}
