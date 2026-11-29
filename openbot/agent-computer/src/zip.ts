/**
 * A small zip writer (D244): files in, one zip out, in memory.
 *
 * Written here rather than imported because the repository carries no zip library and the need is
 * one function: names and bytes in, a standard archive out (local headers, a central directory, the
 * end record; raw deflate, or stored when deflate does not help). No zip64, so the caller keeps the
 * total under 4 GB and the entry count under 65,535 (the workspace caps are far lower). Names are
 * written as UTF-8 (flag bit 11). Nothing is read from disk here and no name is used as a path.
 */
import { deflateRawSync } from "node:zlib";

export type ZipEntry = {
  /** The name inside the archive: `/` separated, relative, never starting with `/` or holding `..`. */
  name: string;
  bytes: Uint8Array;
  /** Last change, milliseconds since 1970. */
  modifiedMs: number;
};

let table: Uint32Array | null = null;

function crc32(bytes: Uint8Array): number {
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1)
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (const byte of bytes)
    crc = (table[(crc ^ byte) & 0xff] as number) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** MS-DOS date and time, in UTC so the same file always gives the same archive. */
function dosTime(ms: number): { time: number; date: number } {
  const d = new Date(Math.max(ms, Date.UTC(1980, 0, 1)));
  return {
    time:
      (d.getUTCHours() << 11) |
      (d.getUTCMinutes() << 5) |
      (d.getUTCSeconds() >> 1),
    date:
      ((d.getUTCFullYear() - 1980) << 9) |
      ((d.getUTCMonth() + 1) << 5) |
      d.getUTCDate(),
  };
}

/** A name that could leave the folder it is unpacked into, on any system's extractor. */
function assertSafeName(name: string): void {
  if (
    !name ||
    // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what is refused
    /[\\:\u0000-\u001f\u007f]/.test(name) ||
    name.startsWith("/") ||
    name.split("/").some((part) => part === "" || part === "." || part === "..")
  ) {
    throw new Error(`Refusing to put "${name}" in a zip.`);
  }
}

export function zipOf(entries: ZipEntry[]): Uint8Array<ArrayBuffer> {
  for (const entry of entries) assertSafeName(entry.name);
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = new TextEncoder().encode(entry.name);
    const crc = crc32(entry.bytes);
    const deflated = deflateRawSync(entry.bytes);
    const useDeflate = deflated.length < entry.bytes.length;
    const data = useDeflate ? new Uint8Array(deflated) : entry.bytes;
    const method = useDeflate ? 8 : 0;
    const { time, date } = dosTime(entry.modifiedMs);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, method, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, entry.bytes.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, data);

    const head = new DataView(new ArrayBuffer(46));
    head.setUint32(0, 0x02014b50, true);
    head.setUint16(4, 20, true);
    head.setUint16(6, 20, true);
    head.setUint16(8, 0x0800, true);
    head.setUint16(10, method, true);
    head.setUint16(12, time, true);
    head.setUint16(14, date, true);
    head.setUint32(16, crc, true);
    head.setUint32(20, data.length, true);
    head.setUint32(24, entry.bytes.length, true);
    head.setUint16(28, name.length, true);
    head.setUint32(42, offset, true);
    central.push(new Uint8Array(head.buffer), name);

    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((total, part) => total + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(
    all.reduce((total, part) => total + part.length, 0),
  );
  let at = 0;
  for (const part of all) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
