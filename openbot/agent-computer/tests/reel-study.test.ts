/**
 * D485 (docs/M1_PLAN.md section 416): the measuring script of the `reel-study` skill
 * (examples/freeduet/reel-study/reel_measure.py) is in the computer image at /opt/reel-study, read only. The first
 * test reads the Dockerfile and builds no image. The others run the script: its parsing with fixed tool outputs and
 * its comparison with fixed numbers (python3), and one real measurement of a 3-second clip where ffmpeg is installed.
 * D489 (section 420): a command line the script does not understand prints the usage and exits with 2.
 */
import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(
  import.meta.dir,
  "..",
  "..",
  "examples",
  "freeduet",
  "reel-study",
  "reel_measure.py",
);

const dirs: string[] = [];
function folder() {
  const dir = mkdtempSync(join(tmpdir(), "reel-study-"));
  dirs.push(dir);
  return dir;
}
afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

function python(cwd: string, ...args: string[]) {
  const done = spawnSync("python3", ["-I", ...args], {
    cwd,
    encoding: "utf8",
  });
  return { code: done.status, out: done.stdout, error: done.stderr };
}

test("the image copies the script after FFmpeg, checks it at build time and makes it read only", () => {
  const dockerfile = readFileSync(
    join(import.meta.dir, "..", "Dockerfile"),
    "utf8",
  );
  const copy =
    "\nCOPY examples/freeduet/reel-study/reel_measure.py /opt/reel-study/\n";
  const start = dockerfile.indexOf(copy);
  expect(start).toBeGreaterThan(-1);
  expect(start).toBeGreaterThan(
    dockerfile.indexOf("COPY --from=ffmpeg-build /out/usr/local /usr/local"),
  );
  expect(start).toBeGreaterThan(dockerfile.lastIndexOf("apt-get install"));
  const lines = dockerfile
    .slice(start + copy.length, dockerfile.indexOf("\n\n", start + 1))
    .split("\n");
  // Whole lines: a check that is commented out, or followed by `|| true`, is another line.
  expect(lines).toEqual([
    "RUN test -s /opt/reel-study/reel_measure.py \\",
    `  && python3 -I -c 'import sys; compile(open(sys.argv[1], "rb").read(), sys.argv[1], "exec")' /opt/reel-study/reel_measure.py \\`,
    "  && chmod 0444 /opt/reel-study/reel_measure.py && chmod 0555 /opt/reel-study",
  ]);
});

/** Loads the script with its `run` replaced by fixed outputs of ffprobe and ffmpeg, then measures. */
const FIXED_TOOLS = `
import sys, types
script, video = sys.argv[1], sys.argv[2]
ns = {"__name__": "reel_measure"}
exec(compile(open(script, "rb").read(), script, "exec"), ns)

def fake(args):
    text = " ".join(args)
    out, err = "", ""
    if args[0] == "ffprobe":
        out = '{"streams": [{"r_frame_rate": "30/1"}], "format": {"duration": "10.0"}}'
    elif "showinfo" in text:
        err = "n:0 pts_time:2.5 x\\nn:1 pts_time:7.5 x\\nn:2 pts_time:12.0 x\\n"
    elif "signalstats" in text:
        target = text.split("file=")[1].split(" ")[0]
        with open(target, "w") as fh:
            for i, (ydif, sat) in enumerate([(0, 10), (0.5, 20), (3, 30), (4.5, 40)]):
                fh.write("frame:%d\\n" % i)
                for key, value in (("YDIF", ydif), ("YMIN", 10), ("YMAX", 112), ("SATAVG", sat), ("YAVG", 80)):
                    fh.write("lavfi.signalstats.%s=%s\\n" % (key, value))
    else:
        err = "I:  -70.0 LUFS\\nPeak:  -9.0 dBFS\\nI:  -16.2 LUFS\\nPeak:  -3.5 dBFS\\n"
    return types.SimpleNamespace(stdout=out, stderr=err)

ns["run"] = fake
ns["measure"](video, "numbers.json", 0.3)
`;

test("the parsing: fixed tool outputs give these numbers", () => {
  const dir = folder();
  writeFileSync(join(dir, "clip.mp4"), "not a video");
  const done = python(dir, "-c", FIXED_TOOLS, script, "clip.mp4");
  expect(done.error).toBe("");
  expect(
    JSON.parse(readFileSync(join(dir, "numbers.json"), "utf8")),
  ).toMatchObject({
    fps: 30,
    duration_s: 10,
    frames: 4,
    // The cut at 12 s is after the end and is not counted.
    cuts: 2,
    cuts_per_min: 12,
    shot_mean_s: 3.333,
    shot_cv: 0.354,
    still_share: 0.333,
    motion_per_30fps: 2.667,
    contrast: 0.4,
    saturation: 25,
    brightness: 80,
    // The last reading is the summary's.
    loudness_lufs: -16.2,
    true_peak_dbfs: -3.5,
  });
});

const REFERENCE = {
  cuts_per_min: 12,
  shot_mean_s: 4,
  shot_cv: 0.4,
  still_share: 0.5,
  motion_per_30fps: 2,
  contrast: 0.5,
  saturation: 20,
  brightness: 100,
  loudness_lufs: -16,
};

function compare(changed: Record<string, unknown>) {
  const dir = folder();
  writeFileSync(join(dir, "mine.mp4"), "mine");
  const st = statSync(join(dir, "mine.mp4"));
  writeFileSync(join(dir, "ref.json"), JSON.stringify(REFERENCE));
  writeFileSync(
    join(dir, "mine.json"),
    JSON.stringify({
      ...REFERENCE,
      true_peak_dbfs: -2,
      source: "mine.mp4",
      bytes: st.size,
      mtime: Math.floor(st.mtimeMs / 1000),
      ...changed,
    }),
  );
  return python(dir, script, "compare", "ref.json", "mine.json");
}

test("the comparison: inside each tolerance passes, outside it is NOT DONE", () => {
  // Each value at the edge of its range.
  const inside = compare({
    cuts_per_min: 15,
    shot_mean_s: 3.2,
    still_share: 0.59,
    brightness: 112,
    loudness_lufs: -17,
    true_peak_dbfs: -1,
  });
  expect(inside.code).toBe(0);
  expect(inside.out).toContain("All rows PASS.");
  const outside = compare({
    cuts_per_min: 15.1,
    brightness: 112.1,
    loudness_lufs: -17.1,
    true_peak_dbfs: -0.9,
  });
  expect(outside.code).toBe(1);
  expect(outside.out).toContain(
    "NOT DONE: cuts_per_min, brightness, loudness_lufs, true_peak_dbfs outside the allowed range.",
  );
});

test("the comparison refuses a measurement older than the video", () => {
  const stale = compare({ bytes: 1 });
  expect(stale.code).toBe(1);
  expect(stale.error).toContain("STALE");
});

test("a command line the script does not understand prints the usage and exits with 2 (D489)", () => {
  const dir = folder();
  for (const args of [
    [],
    ["--help"],
    ["measure", "only-one.mp4"],
    ["compare", "one.json"],
    ["compare", "one.json", "two.json", "three.json"],
    ["study", "a.mp4", "b.json"],
    // A scene threshold with no value, or one that is not a number.
    ["measure", "a.mp4", "b.json", "--scene"],
    ["measure", "a.mp4", "b.json", "--scene", "fast"],
  ]) {
    const done = python(dir, script, ...args);
    expect({ args, code: done.code, out: done.out }).toEqual({
      args,
      code: 2,
      out: "",
    });
    expect(done.error).toBe(
      [
        "usage:",
        `  python3 -I ${script} measure VIDEO OUT.json [--scene 0.3]`,
        `  python3 -I ${script} compare REFERENCE.json YOURS.json`,
        "",
      ].join("\n"),
    );
  }
});

const hasFfmpeg = ["ffmpeg", "ffprobe"].every(
  (tool) => spawnSync(tool, ["-version"]).status === 0,
);
if (!hasFfmpeg)
  console.warn(
    "reel-study: ffmpeg or ffprobe is not installed, the real measurement is skipped.",
  );

test.skipIf(!hasFfmpeg)(
  "a real measurement of a 3-second clip with two cuts",
  () => {
    const dir = folder();
    const made = spawnSync(
      "ffmpeg",
      [
        ...["-loglevel", "error", "-f", "lavfi"],
        ...["-i", "color=c=black:s=320x240:r=30:d=1"],
        ...["-f", "lavfi", "-i", "color=c=white:s=320x240:r=30:d=1"],
        ...["-f", "lavfi", "-i", "color=c=black:s=320x240:r=30:d=1"],
        ...["-f", "lavfi", "-i", "sine=frequency=440:duration=3"],
        ...["-filter_complex", "[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]"],
        ...["-map", "[v]", "-map", "3:a", "-pix_fmt", "yuv420p", "clip.mp4"],
      ],
      { cwd: dir, encoding: "utf8" },
    );
    expect(made.stderr).toBe("");
    const done = python(dir, script, "measure", "clip.mp4", "numbers.json");
    expect(done.code).toBe(0);
    const numbers = JSON.parse(readFileSync(join(dir, "numbers.json"), "utf8"));
    expect(numbers).toMatchObject({
      fps: 30,
      duration_s: 3,
      cuts: 2,
      cuts_per_min: 40,
      shot_mean_s: 1,
    });
    expect(typeof numbers.loudness_lufs).toBe("number");
    expect(typeof numbers.true_peak_dbfs).toBe("number");
  },
  60_000,
);
