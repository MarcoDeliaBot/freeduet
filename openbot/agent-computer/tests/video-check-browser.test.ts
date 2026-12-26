/**
 * D433 (docs/M1_PLAN.md section 364): `video-check`, the checks for a video that code draws. Real renders of
 * small fixtures in a real Chromium, and real ffmpeg files. Asked for by name, like the other browser tests:
 * it needs a browser and ffmpeg.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = process.env.OPENBOT_COMPUTER_BROWSER ? describe : describe.skip;
const TOOL = join(import.meta.dir, "..", "video-check", "video-check.cjs");
const RULES = join(import.meta.dir, "..", "video-check", "RULES.md");
const TIMEOUT = 90_000;

let dir = "";
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "video-check-"));
});
afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

function check(...args: string[]) {
  const done = spawnSync("node", [TOOL, ...args], {
    cwd: dir,
    encoding: "utf8",
    timeout: TIMEOUT - 5_000,
  });
  return { code: done.status, out: `${done.stdout}${done.stderr}` };
}

function sh(command: string) {
  const done = spawnSync("bash", ["-ec", command], {
    cwd: dir,
    encoding: "utf8",
    timeout: TIMEOUT - 5_000,
  });
  expect({ command, status: done.status, stderr: done.stderr }).toMatchObject({
    status: 0,
  });
  return done.stdout;
}

/** A page that follows the frame: it is drawn for 16:9 and for 9:16 by the same file. */
function page(body: string, extra = "") {
  return `<!doctype html><meta charset="utf-8"><style>
  html,body{margin:0;width:100vw;height:100vh;overflow:hidden;font:8vmin/1.3 sans-serif}
  div,p{position:absolute;margin:0;white-space:nowrap}
  @keyframes rise{from{transform:translateY(4vh)}to{transform:none}}
  ${extra}</style><body>${body}`;
}

const CLEAN = page(
  `<div id="title" style="left:10vw;top:20vh;animation:rise 1s both">A clean title</div>
   <p id="note" style="left:10vw;top:60vh;animation:rise 2s both">and a second <span>line</span></p>`,
);
const OUTSIDE = page(
  `<div id="title" style="left:10vw;top:20vh;animation:rise 1s both">Fine</div>
   <div id="late" style="left:90vw;top:50vh;animation:show 2s both">Far too far right</div>`,
  "@keyframes show{0%,49%{visibility:hidden}50%,100%{visibility:visible}}",
);
const OVERLAP = page(
  `<div id="a" style="left:10vw;top:40vh;animation:rise 1s both">The first phrase</div>
   <div id="b" style="left:12vw;top:41vh">The second phrase</div>`,
);

function write(name: string, content: string) {
  writeFileSync(join(dir, name), content);
  return name;
}

run("video-check text: a page, at 16:9 and 9:16", () => {
  test(
    "a clean page passes in both formats",
    () => {
      const done = check("text", write("clean.html", CLEAN));
      expect(done.out).toContain("PASS text 16:9");
      expect(done.out).toContain("PASS text 9:16");
      expect(done.code).toBe(0);
    },
    TIMEOUT,
  );

  test(
    "text outside the frame fails in both formats, with the element, the time and how far",
    () => {
      const done = check("text", write("outside.html", OUTSIDE));
      expect(done.code).toBe(1);
      for (const size of ["16:9", "9:16"])
        expect(done.out).toContain(`FAIL text ${size}`);
      expect(done.out).toMatch(
        /out of frame: div#late "Far too far right"; at 1\.00-1\.75 s; right by \d+ px/,
      );
      expect(done.out).not.toContain("div#title");
    },
    TIMEOUT,
  );

  test(
    "text over text fails in both formats, with both elements, the time and the shared area",
    () => {
      const done = check("text", write("overlap.html", OVERLAP));
      expect(done.code).toBe(1);
      for (const size of ["16:9", "9:16"])
        expect(done.out).toContain(`FAIL text ${size}`);
      expect(done.out).toMatch(
        /overlap: div#a "The first phrase" and div#b "The second phrase"; at 0\.00-0\.75 s; \d+x\d+ px shared/,
      );
    },
    TIMEOUT,
  );

  test(
    "a paused GSAP-style timeline and data-start clips are followed: two scenes in one place pass, a moment of both fails",
    () => {
      const film = (second: number) =>
        `<!doctype html><style>body{margin:0;font:60px sans-serif}div{position:absolute;left:100px}</style><body>
<div data-composition-id="f" data-width="1920" data-height="1080" data-duration="4">
<div data-start="0" data-duration="2" id="one" style="top:100px">Scene one</div>
<div data-start="${second}" data-duration="1.5" id="two" style="top:100px">Scene two</div>
<div id="mover" style="top:400px">Moving</div></div>
<script>window.__timelines={f:{pause(){},duration:()=>4,seek(t){document.getElementById("mover").style.left=(t>3?1700:100)+"px"}}}</script>`;
      const good = check(
        "text",
        write("apart.html", film(2)),
        "--size",
        "16:9",
      );
      expect(good.out).toContain("out of frame: div#mover");
      expect(good.out).not.toContain("overlap");
      const bad = check(
        "text",
        write("both.html", film(1.5)),
        "--size",
        "16:9",
      );
      expect(bad.out).toContain(
        'overlap: div#one "Scene one" and div#two "Scene two"; at 1.50-1.75 s',
      );
      const portrait = check("text", "apart.html", "--size", "9:16");
      expect(portrait.code).toBe(2);
      expect(portrait.out).toContain("drawn at 1920x1080");
    },
    TIMEOUT,
  );

  test(
    "a masked slide-in and SVG text: hidden by a mask is not shown, a marked slide-in passes, SVG text is read",
    () => {
      const done = check(
        "text",
        write(
          "slide.html",
          page(
            `<div style="left:10vw;top:10vh;overflow:hidden;width:60vw;height:12vh"><div style="animation:up 1s both">Behind a mask</div></div>
             <div data-offscreen-ok style="left:10vw;top:40vh;animation:in 1s both">Slides in</div>
             <svg style="position:absolute;left:0;top:60vh" width="100vw" height="20vh"><text x="-40" y="100" font-size="60">Cut in the drawing</text></svg>`,
            "@keyframes up{from{transform:translateY(20vh)}to{transform:none}}@keyframes in{from{transform:translateX(-30vw)}to{transform:none}}",
          ),
        ),
        "--size",
        "16:9",
      );
      expect(done.out).toContain('out of frame: text "Cut in the drawing"');
      expect(done.out).not.toContain("Slides in");
      expect(done.out).not.toContain("Behind a mask");
    },
    TIMEOUT,
  );

  test(
    "what cannot be checked is never a pass: a page that cannot move, a canvas only, a network file",
    () => {
      const still = check(
        "text",
        write("still.html", page("<div>Still</div>")),
      );
      expect(still.code).toBe(2);
      expect(still.out).toContain("NOT CHECKED: the page's time cannot");
      const canvas = check(
        "text",
        write("canvas.html", page("<canvas></canvas>")),
        "--static",
      );
      expect(canvas.code).toBe(2);
      expect(canvas.out).toContain("no text was found");
      const network = check(
        "text",
        write(
          "network.html",
          page('<div>x</div><script src="https://cdn.invalid/g.js"></script>'),
        ),
        "--static",
      );
      expect(network.code).toBe(2);
      expect(network.out).toContain("reaches no network");
    },
    TIMEOUT,
  );
});

run("video-check boxes: frames drawn without a page", () => {
  const layout = (width: number, height: number, second: number[]) =>
    JSON.stringify({
      width,
      height,
      frames: [
        {
          t: 0,
          texts: [
            { name: "title", box: [50, 50, 600, 150] },
            { name: "price", box: second },
          ],
        },
      ],
    });

  test.each([
    [1920, 1080, "16:9"],
    [1080, 1920, "9:16"],
  ])("%ix%i: clean passes, outside and overlap fail", (w, h, size) => {
    const clean = check(
      "boxes",
      write("c.json", layout(w, h, [50, 300, 600, 400])),
    );
    expect(clean.out).toContain(`PASS text ${size}`);
    expect(clean.code).toBe(0);
    const out = check(
      "boxes",
      write("o.json", layout(w, h, [w - 100, 300, w + 40, 400])),
    );
    expect(out.out).toContain('out of frame: "price"; at 0.00 s; right by 40');
    const over = check(
      "boxes",
      write("v.json", layout(w, h, [100, 100, 500, 200])),
    );
    expect(over.out).toContain(
      'overlap: "title" and "price"; at 0.00 s; 400x50 px',
    );
    expect([out.code, over.code]).toEqual([1, 1]);
    const twice = check(
      "boxes",
      write(
        "t.json",
        layout(w, h, [100, 100, 500, 200]).replace("price", "title"),
      ),
    );
    expect(twice.code).toBe(2);
  });
});

run("video-check motion, sound and level, with real ffmpeg files", () => {
  const video = (name: string, source: string, filter = "null") =>
    sh(
      `ffmpeg -v error -y -f lavfi -i "${source}" -vf "${filter}" -t 1 -r 30 -pix_fmt yuv420p ${name}`,
    );

  test(
    "a still opening card fails, fading in or not, and so does black; movement from the first frame passes",
    () => {
      video("moving.mp4", "testsrc2=s=640x360:r=30");
      video(
        "card.mp4",
        "color=c=navy:s=640x360:r=30",
        "drawbox=x=100:y=100:w=300:h=80:color=white:t=fill",
      );
      video(
        "fade.mp4",
        "color=c=navy:s=640x360:r=30",
        "drawbox=x=100:y=100:w=300:h=80:color=white:t=fill,fade=in:d=0.5",
      );
      video("black.mp4", "color=c=black:s=640x360:r=30");
      expect(check("motion", "moving.mp4").code).toBe(0);
      for (const name of ["card.mp4", "fade.mp4", "black.mp4"]) {
        const done = check("motion", name);
        expect({ name, code: done.code }).toEqual({ name, code: 1 });
        expect(done.out).toContain("still opening");
      }
    },
    TIMEOUT,
  );

  /** Seeded, so a run repeats. With seed 20 the first encode peaks over -1 dBFS (-0.8 with ffmpeg 6.1). */
  const loudFile = (name: string, seed: number) =>
    sh(
      `ffmpeg -v error -y -f lavfi -i testsrc2=s=320x180:r=30 -f lavfi -i "anoisesrc=color=pink:sample_rate=48000:amplitude=0.9:seed=${seed}" -filter_complex "[1:a]volume=2[a]" -map 0:v -map "[a]" -t 8 -pix_fmt yuv420p -c:a aac ${name}`,
    );

  test.each([1, 20])(
    "seed %i: a loud file fails the sound check, and level brings it to -14 LUFS within 1 LU without touching it",
    (seed) => {
      const input = `loud${seed}.mp4`;
      const output = `levelled${seed}.mp4`;
      loudFile(input, seed);
      const before = readFileSync(join(dir, input));
      const loud = check("sound", input);
      expect(loud.code).toBe(1);
      expect(loud.out).toContain("is not -14 plus or minus 1");

      const done = check("level", input, output);
      expect(done.out).toContain("PASS sound");
      expect(done.code).toBe(0);
      // The file under the output name is the one that was measured.
      const again = check("sound", output).out;
      const found = /PASS sound: (-[\d.]+) LUFS.*peak (-[\d.]+) dBFS/.exec(
        again,
      );
      expect(Math.abs(Number(found?.[1]) + 14)).toBeLessThanOrEqual(1);
      expect(Number(found?.[2])).toBeLessThanOrEqual(-1);
      if (seed === 20) expect(done.out).toContain("note: attempt 1 gave");
      expect(readFileSync(join(dir, input)).equals(before)).toBe(true);
      expect(readdirSync(dir).filter((n) => n.startsWith(".level-"))).toEqual(
        [],
      );
      expect(check("level", input, output).code).toBe(2);
    },
    TIMEOUT,
  );

  test(
    "a file that cannot reach the level fails, and no output file is left",
    () => {
      // Short sharp clicks: the peak limit stops them far below -14 LUFS.
      sh(
        'ffmpeg -v error -y -f lavfi -i "aevalsrc=if(lt(mod(t\\,1)\\,0.002)\\,0.9\\,0.001*sin(2*PI*300*t)):s=48000:d=8" clicks.wav',
      );
      const done = check("level", "clicks.wav", "clicks-out.wav");
      expect(done.code).toBe(1);
      expect(done.out).toContain("FAIL sound");
      expect(done.out).toContain("was not written");
      expect(existsSync(join(dir, "clicks-out.wav"))).toBe(false);
      expect(readdirSync(dir).filter((n) => n.startsWith(".level-"))).toEqual(
        [],
      );
    },
    TIMEOUT,
  );

  test(
    "the commands in RULES.md run: three effects made by code, and music that drops under the voice",
    () => {
      mkdirSync(join(dir, "sfx"), { recursive: true });
      const blocks = [
        ...readFileSync(RULES, "utf8").matchAll(/```bash\n([\s\S]*?)```/g),
      ].map((match) => match[1] as string);
      expect(blocks).toHaveLength(4);
      // A voice that speaks in the second half only, and a steady music bed.
      sh(
        'ffmpeg -v error -y -f lavfi -i "sine=f=300:r=48000:d=3" -af "adelay=3000:all=1" voice.wav && ffmpeg -v error -y -f lavfi -i "sine=f=1500:r=48000:d=6" music.wav',
      );
      for (const block of blocks) sh(block);
      for (const name of ["whoosh", "click", "hit"]) {
        const seconds = Number(
          sh(
            `ffprobe -v error -show_entries format=duration -of csv=p=0 sfx/${name}.wav`,
          ),
        );
        expect(seconds).toBeGreaterThan(0.05);
      }
      // The music's own band, without the voice: quieter while the voice speaks.
      const level = (from: number) =>
        Number(
          /mean_volume: (-?[\d.]+) dB/.exec(
            sh(
              `ffmpeg -nostdin -ss ${from} -t 2 -i mix.wav -af "highpass=f=1200,highpass=f=1200,volumedetect" -f null - 2>&1`,
            ),
          )?.[1],
        );
      expect(level(0.5) - level(3.5)).toBeGreaterThan(6);
    },
    TIMEOUT,
  );
});
