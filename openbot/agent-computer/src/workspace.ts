/**
 * The Bot's files, and the boundary they must not escape.
 *
 * The computer has a `/workspace` volume so that anything a Bot should still have next week
 * survives the container. A Bot can read and write in it, which turns a durable directory into an
 * attack surface: the process runs as root inside its container, so `write_file("../../etc/passwd")`
 * is the obvious first thing to try and `read_file("../../root/.ssh/id_rsa")` the second.
 *
 * Path confinement is enforced in three layers:
 *
 *  1. Absolute paths are refused outright. A Bot names a file relative to its own workspace; there is
 *     no legitimate request that begins with `/`.
 *  2. The resolved path must be inside the root lexically. This catches `..` traversal.
 *  3. The resolved path must still be inside the root after symlinks are followed. This is the layer
 *     people miss: a symlink placed inside the workspace (by an earlier write, or by a page the Bot
 *     downloaded something from) passes the lexical check and then points anywhere on the filesystem.
 *     For a write, the file may not exist yet, so the deepest existing ancestor gets resolved, which
 *     is the directory the write will land in, AND the name itself is resolved when something is
 *     already there, because `writeFile` follows a link at the last component too.
 *
 * A factory taking its root as an argument rather than reading the environment, so the confinement
 * can be tested against a temporary directory instead of being taken on trust.
 */
import { constants } from "node:fs";
import {
  lstat,
  mkdir,
  open,
  readdir,
  readFile,
  readlink,
  realpath,
  rmdir,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import { type ZipEntry, zipOf } from "./zip";

export class WorkspacePathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkspacePathError";
  }
}

export class WorkspaceFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkspaceFileError";
  }
}

export class WorkspaceFileNotFoundError extends WorkspaceFileError {}

export class WorkspaceFileTooLargeError extends WorkspaceFileError {}

export type WorkspaceLimits = {
  /**
   * Most bytes a read hands back.
   *
   * Bounded for the same reason page text is: the contents go into a model's context, and one large
   * file would push the rest of the conversation out of it.
   */
  readBytes: number;
  /** Most bytes a single write accepts, so a loop cannot fill the volume. */
  writeBytes: number;
  /** Most entries a listing describes, so a Bot cannot paste a whole disk into its own context. */
  listEntries: number;
  /** Most bytes one download may stream, so a large artifact cannot exhaust the connection. */
  downloadBytes: number;
};

/**
 * One thing in the workspace. Folders included so a Bot can see the shape, not just the leaves.
 *
 * Mirrors `WorkspaceEntry` in the server's published contract (`server/src/computer/schema.ts`), the
 * same way `SnapshotElement` does. Duplicated rather than shared because this process is a separate
 * deployable with no code in common with the server; the two must be changed together, and a field
 * added here and not there is invisible until a Bot asks for it.
 */
export type WorkspaceEntry = {
  /** Relative to the workspace root, which is the only form a request may use. */
  path: string;
  kind: "file" | "folder";
  bytes?: number;
};

/** One finished file in the out folder (D194). Names, sizes and times only: no content. */
export type FinishedFile = {
  /** Relative to the workspace root and always starting with `out/`, so a download link can use it as it is. */
  path: string;
  name: string;
  bytes: number;
  /** Last change, milliseconds since 1970. */
  modifiedMs: number;
};

/** The folder of finished work, relative to the workspace root (D194). */
export const FINISHED_FOLDER = "out";
/** How many levels below the out folder the listing goes. */
const FINISHED_DEPTH = 8;

export const DEFAULT_WORKSPACE_LIMITS: WorkspaceLimits = {
  readBytes: 64_000,
  writeBytes: 1_000_000,
  listEntries: 500,
  downloadBytes: 100 * 1024 * 1024,
};

export function createWorkspace(
  rootPath: string,
  limits: WorkspaceLimits = DEFAULT_WORKSPACE_LIMITS,
) {
  const finishedStart = (folder: string | undefined) =>
    finishedStartIn(rootPath, folder);
  const walkFinished = (root: string, start: string) =>
    walkFinishedIn(limits, root, start);

  /**
   * Turn a Bot's requested path into a real one inside the workspace, or refuse.
   *
   * `forWrite` changes only which part of the path must already exist: a read resolves the file
   * itself, a write resolves the directory it would be created in.
   */
  async function resolvePath(
    requested: string,
    forWrite: boolean,
  ): Promise<string> {
    if (typeof requested !== "string" || !requested.trim()) {
      throw new WorkspacePathError("A file path is required.");
    }
    const wanted = requested.trim();

    if (isAbsolute(wanted)) {
      throw new WorkspacePathError(
        "Use a path relative to your workspace, not an absolute one.",
      );
    }
    // Refused explicitly rather than left to the containment check, so the Bot is told what it did
    // wrong and can correct it, instead of receiving a generic denial it may retry verbatim.
    if (wanted.split(/[\\/]/).includes("..")) {
      throw new WorkspacePathError(
        "A file path may not contain '..'. You can only reach files inside your own workspace.",
      );
    }

    const root = await realpath(rootPath);
    const target = resolve(root, wanted);
    assertInside(root, target);

    // Layer three. Resolve what exists on disk and check again, because everything above
    // reasons about the path as text and a symlink makes the text a lie.
    const anchor = forWrite ? dirname(target) : target;
    let realAnchor: string;
    try {
      realAnchor = await realpath(anchor);
    } catch {
      if (!forWrite) {
        throw new WorkspaceFileNotFoundError(`There is no file at ${wanted}.`);
      }
      // The parent directory does not exist yet. Walk up to the nearest one that does and verify it,
      // so a write into a new subdirectory is allowed but cannot be aimed through a symlink.
      realAnchor = await nearestExistingAncestor(root, anchor);
    }
    assertInside(root, realAnchor, wanted);

    if (!forWrite) return realAnchor;

    /*
     * Layer three again, for the last component rather than the directory holding it.
     *
     * Containing `dirname(target)` proves where a NEW file would be created. It proves nothing about
     * a name that already exists, and `writeFile` follows a symlink at the last component the same
     * way `readFile` does. A link at `notes.txt` pointing at `/root/.ssh/authorized_keys` passes
     * every check above, having no `..`, not being absolute, and sitting directly in the workspace,
     * and the bytes land outside the volume. The read side already refuses the identical link; the
     * write side was the asymmetry.
     *
     * The link has to get there first, which takes a shell or an archive that was unpacked with one,
     * so this is not a fresh escape for a Bot that already has `run_command`: that Bot can write
     * outside directly. What it is, is a hole in what the gateway can still see. The decision and the
     * audit row are both made against the path as the Bot asked for it, so a rule written for
     * `credentials/` or `*.env` is evaluated against `notes.txt` and never sees the file that gets
     * written, and the row names a file in the workspace that nothing touched. A deployment that
     * denies `run_command` and allows writes is relying on exactly that, and so is one reading the
     * trail afterwards. A permissive workspace is a decision a deployment can make. A trail that
     * describes a different file from the one on disk is not.
     */
    const landing = await writeDestination(target, wanted);
    if (landing === target) return target;

    // A link was followed, so the destination gets the checks the requested path already passed:
    // inside lexically, and inside after the directory holding it is resolved.
    /*
     * The holder is resolved BEFORE either check. `root` is a real path, so comparing it against a
     * destination that still runs through a symlinked ancestor refuses a link that points straight
     * back inside, which is what happens wherever the workspace sits behind one.
     */
    const holder = await realpath(dirname(landing)).catch(() => null);
    if (holder === null) {
      throw new WorkspacePathError(
        `${wanted} points at somewhere that does not exist, so where a write would land cannot be established.`,
      );
    }
    assertInside(root, holder, wanted);
    const resolved = join(holder, basename(landing));
    assertInside(root, resolved, wanted);
    return resolved;
  }

  return {
    resolvePath,

    /**
     * What is in the workspace.
     *
     * Recursive, because a Bot that saved `reports/august/summary.csv` needs to find it again, and a
     * listing that stops at the first level would show a `reports` directory and no way in. Bounded by
     * entry count for the same reason everything else here is bounded.
     */
    async list(requested = "."): Promise<{
      path: string;
      entries: WorkspaceEntry[];
      truncated: boolean;
    }> {
      const root = await realpath(rootPath);
      // "." and "" both mean the workspace itself, which `resolvePath` would reject as a bare relative
      // path with nothing in it. Anything else goes through the same confinement as a read.
      const start =
        requested === "." || requested.trim() === ""
          ? root
          : await resolvePath(requested, false);

      const info = await stat(start).catch(() => null);
      if (!info) {
        throw new WorkspaceFileError(`There is no folder at ${requested}.`);
      }
      if (!info.isDirectory()) {
        throw new WorkspaceFileError(`${requested} is a file, not a folder.`);
      }

      const entries: WorkspaceEntry[] = [];
      let truncated = false;

      const walk = async (dir: string): Promise<void> => {
        if (truncated) return;
        const found = await readdir(dir, { withFileTypes: true });
        for (const item of found) {
          if (entries.length >= limits.listEntries) {
            truncated = true;
            return;
          }
          const full = `${dir}/${item.name}`;
          // Relative to the workspace root, because that is the only form a Bot may name in a request.
          const shown = underRoot(root, full);
          if (item.isDirectory()) {
            entries.push({ path: shown, kind: "folder" });
            await walk(full);
            continue;
          }
          if (!item.isFile()) continue;
          const size = await stat(full).catch(() => null);
          entries.push({
            path: shown,
            kind: "file",
            ...(size ? { bytes: size.size } : {}),
          });
        }
      };

      await walk(start);
      return { path: requested, entries, truncated };
    },

    /**
     * The finished work (D194): the files under `out/`, read only, for the person's Files panel.
     *
     * Only `out/` and below. The folder is resolved with `realpath` and must still be inside the
     * workspace, so an `out` that is a link to somewhere else is refused. A link met inside the folder
     * is never followed: it is left out of the listing, because a `Dirent` that is a link is neither a
     * file nor a folder here. Names that start with a dot are left out, folders included. Names, sizes
     * and times only, never content. Capped at `listEntries`, and `truncated` says so. A missing
     * folder is an empty list, not an error: nothing has been saved yet.
     */
    async listFinished(): Promise<{
      files: FinishedFile[];
      truncated: boolean;
    }> {
      const { root, start } = await finishedStart(undefined);
      return walkFinished(root, start);
    },

    /**
     * The finished work as one zip (D244): the whole `out/` folder, or one subfolder of it (`folder`,
     * relative to the workspace, `out/site`). The same walk as the listing, so the same rules: only
     * `out/` and below, links never followed (a link is left out, and a subfolder that is a link is
     * refused), hidden names left out, at most `listEntries` files. `only`, when given, keeps just
     * those listed paths (the server passes the ones the policy lets the person download). Each file is
     * looked at again before it is read, and its real path must still be inside the folder. Caps: the
     * files together may not pass `downloadBytes`, and more than `listEntries` files is refused (zip a
     * subfolder instead): a zip is never silently partial. Names inside the zip are relative to the
     * folder that was zipped.
     */
    async zipFinished(
      folder?: string,
      only?: readonly string[],
    ): Promise<{ name: string; bytes: number; body: Blob; count: number }> {
      const { root, start, base } = await finishedStart(folder);
      const found = await walkFinished(root, start);
      if (found.truncated) {
        throw new WorkspaceFileTooLargeError(
          `There are more than ${limits.listEntries} files here. Zip one subfolder instead.`,
        );
      }
      const allowed = only ? new Set(only) : null;
      const wanted = found.files.filter(
        (file) => !allowed || allowed.has(file.path),
      );
      if (wanted.length === 0) {
        throw new WorkspaceFileNotFoundError(
          "There are no finished files to zip.",
        );
      }
      let total = 0;
      for (const file of wanted) total += file.bytes;
      if (total > limits.downloadBytes) {
        throw new WorkspaceFileTooLargeError(
          "These files are too big to zip together. Zip one subfolder instead.",
        );
      }
      const entries: ZipEntry[] = [];
      let read = 0;
      for (const file of wanted) {
        const full = join(root, file.path);
        const info = await lstat(full).catch(() => null);
        if (!info?.isFile()) continue;
        const real = await realpath(full).catch(() => null);
        if (!real) continue;
        try {
          assertInside(start, real, file.path);
        } catch {
          continue;
        }
        // Opened without following a link, and the handle itself must be the file that was listed:
        // a swap for a link in the gap since `realpath` is refused, not read.
        const handle = await open(
          real,
          constants.O_RDONLY | constants.O_NOFOLLOW,
        ).catch(() => null);
        if (!handle) continue;
        let bytes: Buffer;
        try {
          const opened = await handle.stat();
          if (
            !opened.isFile() ||
            opened.dev !== info.dev ||
            opened.ino !== info.ino
          ) {
            continue;
          }
          // The cap is enforced while reading: never more than the room left, plus one byte to see it.
          const room = limits.downloadBytes - read;
          const buffer = Buffer.alloc(Math.min(opened.size, room) + 1);
          let got = 0;
          while (got < buffer.length) {
            const { bytesRead } = await handle.read(
              buffer,
              got,
              buffer.length - got,
              got,
            );
            if (bytesRead === 0) break;
            got += bytesRead;
          }
          bytes = buffer.subarray(0, got);
        } finally {
          await handle.close();
        }
        read += bytes.length;
        if (read > limits.downloadBytes) {
          throw new WorkspaceFileTooLargeError(
            "These files are too big to zip together. Zip one subfolder instead.",
          );
        }
        entries.push({
          name: file.path.slice(base.length),
          bytes,
          modifiedMs: file.modifiedMs,
        });
      }
      if (entries.length === 0) {
        throw new WorkspaceFileNotFoundError(
          "There are no finished files to zip.",
        );
      }
      const archive = zipOf(entries);
      const label = base.replace(/\/$/, "").split("/").pop() || FINISHED_FOLDER;
      return {
        name: `${label}.zip`,
        bytes: archive.length,
        body: new Blob([archive], { type: "application/zip" }),
        count: entries.length,
      };
    },

    /** Read a text file. Bounded, and it says when it gave you less than the whole thing. */
    async read(requested: string): Promise<{
      path: string;
      text: string;
      truncated: boolean;
      bytes: number;
    }> {
      const full = await resolvePath(requested, false);
      const info = await stat(full).catch(() => null);
      if (!info) {
        throw new WorkspaceFileError(`There is no file at ${requested}.`);
      }
      if (info.isDirectory()) {
        throw new WorkspaceFileError(
          `${requested} is a directory, not a file.`,
        );
      }

      const buffer = await readFile(full);
      const slice = buffer.subarray(0, limits.readBytes);
      return {
        path: requested,
        // Decoded as UTF-8. A binary file therefore comes back as replacement characters rather
        // than as a base64 blob nothing can read: this tool is for the notes, CSVs and JSON a Bot
        // actually works with, and pretending otherwise would invite it to try images.
        text: slice.toString("utf8"),
        truncated: buffer.byteLength > slice.byteLength,
        bytes: buffer.byteLength,
      };
    },

    /**
     * Open a file as raw bytes for a download.
     *
     * The same `resolvePath` used by text reads enforces the workspace boundary, including symlink
     * resolution. The file is streamed from disk rather than read into a string, so PDFs, images and
     * archives are returned byte-for-byte and the text read limit does not apply.
     */
    async download(requested: string): Promise<{
      path: string;
      name: string;
      bytes: number;
      body: Blob;
    }> {
      const full = await resolvePath(requested, false);
      const info = await stat(full).catch(() => null);
      if (!info) {
        throw new WorkspaceFileNotFoundError(
          `There is no file at ${requested}.`,
        );
      }
      if (!info.isFile()) {
        throw new WorkspaceFileError(`${requested} is not a file.`);
      }
      if (info.size > limits.downloadBytes) {
        throw new WorkspaceFileTooLargeError(
          `That file is ${info.size} bytes and the download limit is ${limits.downloadBytes}.`,
        );
      }

      return {
        path: requested,
        name: basename(requested.replace(/\\/g, "/")) || "download",
        bytes: info.size,
        // Bun serves this file without reading it into memory, and preserves the byte length a
        // ReadableStream response loses. The caller still receives the raw bytes unchanged.
        body: Bun.file(full),
      };
    },

    /** Write a text file, creating parent directories inside the workspace as needed. */
    async write(
      requested: string,
      contents: string,
      options: { append?: boolean } = {},
    ): Promise<{ path: string; bytes: number; appended: boolean }> {
      if (typeof contents !== "string") {
        throw new WorkspaceFileError("The contents to write must be text.");
      }
      const bytes = Buffer.byteLength(contents, "utf8");
      if (bytes > limits.writeBytes) {
        throw new WorkspaceFileError(
          `That is ${bytes} bytes and the limit is ${limits.writeBytes}.`,
        );
      }

      const full = await resolvePath(requested, true);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, contents, {
        encoding: "utf8",
        flag: options.append ? "a" : "w",
      });
      return { path: requested, bytes, appended: options.append === true };
    },

    /**
     * Delete one finished task's whiteboard (D272), and its two folders when they are then empty.
     *
     * The ONLY removal this computer has, and it can remove nothing else: the path must be exactly
     * `.ai/handoff/hop-<24 lowercase hex>/history/whiteboard.json` (the rule is repeated here and in the
     * server's gateway on purpose: either side alone refuses everything else). A link at any step of
     * the path (`.ai`, `handoff`, `hop-...`, `history`, the file) is refused and nothing is touched;
     * each step is looked at with `lstat`, never followed. The file is then removed with `unlink`
     * (which never follows a link) and the folders with `rmdir`, which refuses a folder that holds anything.
     * Never offered to a Bot: no tool reaches it, and the server's gateway is the only caller.
     */
    async deleteBoard(requested: string): Promise<{
      path: string;
      deleted: true;
      foldersRemoved: number;
    }> {
      if (typeof requested !== "string" || !BOARD_PATH.test(requested)) {
        throw new WorkspacePathError(
          "Only a finished task's whiteboard file can be deleted here.",
        );
      }
      const root = await realpath(rootPath);
      const parts = requested.split("/");
      // The whole chain, link by link, before anything is removed.
      let current = root;
      for (const [index, part] of parts.entries()) {
        current = join(current, part);
        const own = await lstat(current).catch(() => null);
        if (!own) {
          throw new WorkspaceFileNotFoundError(
            `There is no file at ${requested}.`,
          );
        }
        if (own.isSymbolicLink()) {
          throw new WorkspacePathError(
            `${parts.slice(0, index + 1).join("/")} is a link, so nothing was deleted.`,
          );
        }
        const last = index === parts.length - 1;
        if (last ? !own.isFile() : !own.isDirectory()) {
          throw new WorkspacePathError(
            `${parts.slice(0, index + 1).join("/")} is not what a whiteboard's place should hold, so nothing was deleted.`,
          );
        }
      }
      const historyDir = dirname(current);
      const hopDir = dirname(historyDir);
      // The real place must be the lexical one: a swap for a link since the walk is refused.
      const realHistory = await realpath(historyDir).catch(() => null);
      if (realHistory !== historyDir) {
        throw new WorkspacePathError(
          "The whiteboard's folder is not where it should be, so nothing was deleted.",
        );
      }
      await unlink(current);
      let foldersRemoved = 0;
      for (const folder of [historyDir, hopDir]) {
        try {
          await rmdir(folder);
          foldersRemoved += 1;
        } catch {
          // Not empty (or already gone): the folder stays, and so does the one above it.
          break;
        }
      }
      return { path: requested, deleted: true, foldersRemoved };
    },
  };
}

/**
 * `full` as the workspace names it, relative to `root` with `/` between the parts (D293). The walks join
 * with `/` below a start that `realpath` returned, which on Windows has `\` in it, so a folder asked for
 * by name came back as `.ai\notes/x.json`, a path nobody asks for. Where the separator is already `/`
 * the string is returned as it was.
 */
export function underRoot(
  root: string,
  full: string,
  separator: string = sep,
): string {
  const shown = full.slice(root.length + 1);
  return separator === "/" ? shown : shown.split(separator).join("/");
}

/** The one path a whiteboard removal may name (D272): the same rule is in the server's gateway. */
const BOARD_PATH =
  /^\.ai\/handoff\/hop-[0-9a-f]{24}\/history\/whiteboard\.json$/;

/**
 * Where the finished-work walk starts (D194, D244): `out/` itself, or a subfolder of it. The folder
 * is resolved with `realpath` and must stay inside the workspace; a link at `out` or at any part of
 * a subfolder is refused; a missing `out` has nothing to walk. `base` is the prefix to cut from a path
 * for a name inside a zip (`out/` or `out/site/`).
 */
async function finishedStartIn(
  rootPath: string,
  folder: string | undefined,
): Promise<{ root: string; start: string; base: string }> {
  const root = await realpath(rootPath);
  const parts = (folder ?? FINISHED_FOLDER).split("/");
  if (
    parts[0] !== FINISHED_FOLDER ||
    parts.length > FINISHED_DEPTH + 1 ||
    parts.some((part, index) =>
      index > 0
        ? !part ||
          part === ".." ||
          part === "." ||
          part.startsWith(".") ||
          part.includes("\\")
        : false,
    )
  ) {
    throw new WorkspacePathError(
      "Only the out folder and the folders inside it can be zipped.",
    );
  }
  let current = root;
  for (const part of parts) {
    const full = join(current, part);
    // A link at any step must be seen before it is followed.
    const own = await lstat(full).catch(() => null);
    if (!own) {
      if (part === FINISHED_FOLDER && parts.length === 1) {
        return { root, start: "", base: `${FINISHED_FOLDER}/` };
      }
      throw new WorkspaceFileNotFoundError(`There is no folder at ${folder}.`);
    }
    // A link at `out`, even one that stays inside the workspace, is not the folder of finished work.
    if (own.isSymbolicLink()) {
      throw new WorkspacePathError(
        `${parts.slice(0, parts.indexOf(part) + 1).join("/")} is a link, not a folder inside your workspace.`,
      );
    }
    if (!own.isDirectory()) {
      throw new WorkspacePathError(
        `${FINISHED_FOLDER} is not a folder inside your workspace.`,
      );
    }
    current = full;
  }
  const realFolder = await realpath(current).catch(() => null);
  if (!realFolder) return { root, start: "", base: `${FINISHED_FOLDER}/` };
  assertInside(root, realFolder, FINISHED_FOLDER);
  if (realFolder === root || !(await stat(realFolder)).isDirectory()) {
    throw new WorkspacePathError(
      `${FINISHED_FOLDER} is not a folder inside your workspace.`,
    );
  }
  return { root, start: realFolder, base: `${parts.join("/")}/` };
}

/** A file name that is legal here but would be a path, a drive or a control sequence somewhere else. */
export function unsafeFinishedName(name: string): boolean {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what is refused
  return /[\\:\u0000-\u001f\u007f]/.test(name) || name.startsWith("/");
}

/** The files below `start`, newest first: links, hidden names and anything but plain files left out. */
async function walkFinishedIn(
  limits: WorkspaceLimits,
  root: string,
  start: string,
): Promise<{ files: FinishedFile[]; truncated: boolean }> {
  if (!start) return { files: [], truncated: false };
  const files: FinishedFile[] = [];
  let truncated = false;
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (truncated) return;
    const found = await readdir(dir, { withFileTypes: true });
    found.sort((a, b) => a.name.localeCompare(b.name));
    for (const item of found) {
      if (item.name.startsWith(".")) continue;
      // A name a Windows extractor would read as a path (`a\..\..\x.bat`, `C:x`), or one with a control
      // character, is left out of the listing and the zip alike (D244).
      if (unsafeFinishedName(item.name)) continue;
      const full = `${dir}/${item.name}`;
      if (item.isDirectory()) {
        // Looked at again just before going in: a folder swapped for a link since `readdir` is skipped.
        const now = await lstat(full).catch(() => null);
        if (!now?.isDirectory()) continue;
        if (depth < FINISHED_DEPTH) await walk(full, depth + 1);
        if (truncated) return;
        continue;
      }
      if (!item.isFile()) continue;
      if (files.length >= limits.listEntries) {
        truncated = true;
        return;
      }
      const info = await lstat(full).catch(() => null);
      if (!info?.isFile()) continue;
      files.push({
        path: underRoot(root, full),
        name: item.name,
        bytes: info.size,
        modifiedMs: Math.round(info.mtimeMs),
      });
    }
  };
  await walk(start, 0);
  files.sort((a, b) => b.modifiedMs - a.modifiedMs);
  return { files, truncated };
}

export type Workspace = ReturnType<typeof createWorkspace>;

/** Containment, as a path comparison that cannot be fooled by a shared prefix. */
function assertInside(root: string, candidate: string, shown?: string): void {
  const rel = relative(root, candidate);
  // `relative` returns "" for the root itself, which is inside. It returns something starting with
  // ".." for anything outside, and an absolute path when the two are on different roots. Comparing
  // with startsWith on the raw strings instead would let "/workspace-evil" pass as "/workspace".
  const outside =
    rel !== "" &&
    (rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel));
  if (outside) {
    throw new WorkspacePathError(
      `${shown ?? candidate} is outside your workspace, so it cannot be reached.`,
    );
  }
}

/**
 * How many links a chain may pass through before it is treated as a cycle rather than a path.
 *
 * Linux gives up at 40. Anything approaching this is a loop or a deliberate attempt to make the walk
 * expensive, and neither is a file a Bot needs to write.
 */
const MAX_LINK_HOPS = 32;

/**
 * Where a write to `target` would actually put the bytes.
 *
 * Returns `target` unchanged when nothing is there or what is there is not a link, which is every
 * ordinary write. Only a name that is already a symlink walks.
 *
 * Walked with `lstat` and `readlink` rather than resolved with `realpath`, because `realpath` throws
 * on a DANGLING link and `writeFile` creates the file at its destination regardless. A link aimed at
 * a name that does not exist yet would otherwise escape through the failure path rather than the
 * success one, which is the harder version of the bug to notice.
 *
 * Confining rather than forbidding, the same as the read side. A link that points back inside the
 * workspace keeps working: refusing every link would be easier and would break legitimate use.
 */
async function writeDestination(
  target: string,
  shown: string,
): Promise<string> {
  let current = target;
  for (let hop = 0; hop <= MAX_LINK_HOPS; hop += 1) {
    const entry = await lstat(current).catch(() => null);
    // Nothing there, or something that is not a link. This is where the write lands.
    if (entry === null || !entry.isSymbolicLink()) return current;
    // A relative link is relative to the directory the link sits in, not to the workspace root.
    current = resolve(dirname(current), await readlink(current));
  }
  throw new WorkspacePathError(
    `${shown} is a chain of links that does not settle, so where a write would land cannot be established.`,
  );
}

/** The closest ancestor of `target` that exists, never above `root`. */
async function nearestExistingAncestor(
  root: string,
  target: string,
): Promise<string> {
  let current = target;
  for (;;) {
    try {
      return await realpath(current);
    } catch {
      const parent = dirname(current);
      if (parent === current) {
        // Ran out of path without finding anything. Only reachable if the root itself vanished.
        throw new WorkspacePathError("The workspace directory is missing.");
      }
      assertInside(root, parent);
      current = parent;
    }
  }
}
