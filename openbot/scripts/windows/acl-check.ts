/**
 * D294, the native Windows launcher: is this folder or file the person's alone?
 *
 * The launcher (freeduet.ps1) calls this instead of judging an access list in PowerShell, so that there is ONE
 * implementation of "owner-only" and the backup uses the same one: `isOwnerOnlyAcl` in
 * server/src/freeduet/adopt/backup.ts. See docs/design/windows-native.md, section 15.
 *
 *   bun scripts/windows/acl-check.ts folder|file <path>   inherited entries of the person, the system and the
 *                                                         Administrators group are fine (a folder of the person's
 *                                                         own profile takes its list from its parent)
 *   bun scripts/windows/acl-check.ts strict <path>        the backup's rule: protected, no inherited entry
 *   bun scripts/windows/acl-check.ts restrict <path>      icacls /inheritance:r with the backup's grant, then
 *                                                         the strict rule, read back
 *
 * It prints the verdict and the entries it read (SIDs and entry kinds only: never a file's content). Exit 0 is
 * owner-only, 1 is not, 2 is "could not be read or set".
 */
import {
  isOwnerOnlyAcl,
  readAcl,
  restrictToOwner,
  spawner,
} from "../../server/src/freeduet/adopt/backup";

const [mode, path] = process.argv.slice(2);
if (
  !path ||
  !["folder", "file", "strict", "restrict"].includes(mode ?? "")
) {
  console.error("usage: acl-check.ts folder|file|strict|restrict <path>");
  process.exit(2);
}

try {
  if (mode === "restrict") {
    await restrictToOwner(path, spawner);
  }
  const read = await readAcl(path, spawner);
  const ok = isOwnerOnlyAcl(read, {
    allowInherited: mode === "folder" || mode === "file",
  });
  console.log(
    `${ok ? "owner-only" : "NOT owner-only"} (${mode}): user ${read.user}, protected ${read.protectedList}, entries ${
      read.rules
        .map(
          (rule) =>
            `${rule.type} ${rule.sid}${rule.inherited ? " inherited" : ""}`,
        )
        .join("; ") || "none"
    }`,
  );
  process.exit(ok ? 0 : 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
}
