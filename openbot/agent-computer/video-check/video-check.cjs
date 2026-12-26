#!/usr/bin/env node
/*
 * video-check (D433, docs/M1_PLAN.md section 364): checks for a video that code draws. Ours. It needs
 * Node, `playwright` with its Chromium (the text check of a page) and ffmpeg, all already in the computer
 * image. It reaches no network.
 *
 *   node video-check.cjs text PAGE.html [--size 16:9|9:16] [--duration S] [--step S] [--static]
 *   node video-check.cjs boxes LAYOUT.json
 *   node video-check.cjs motion VIDEO
 *   node video-check.cjs sound VIDEO_OR_AUDIO
 *   node video-check.cjs level IN OUT
 *
 * Exit 0: PASS. Exit 1: FAIL. Exit 2: nothing could be checked, which is never a pass.
 */
const { spawnSync } = require("node:child_process");
const {
  constants,
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} = require("node:fs");
const { basename, dirname, join, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const SIZES = { "16:9": [1920, 1080], "9:16": [1080, 1920] };
/** Pixels a box may pass the edge, or two boxes may share, before it counts. */
const SLACK = 2;
const MAX_SAMPLES = 600;
const MAX_PROBLEMS = 40;
/** The level of a finished video: integrated loudness, its tolerance, and the highest true peak. */
const LUFS = -14;
const LUFS_TOLERANCE = 1;
const PEAK = -1;
/** `level`: the peak the first encode aims at, the spare taken off after an overshoot, and the tries. */
const PEAK_AIM = -1.5;
const PEAK_SPARE = 0.5;
const LEVEL_TRIES = 6;
/** The lowest peak target `loudnorm` takes. */
const PEAK_FLOOR = -9;
/** The first frames that are compared, and how much of the picture must change in them. */
const MOTION_SECONDS = 0.25;
const MOTION_SHARE = 0.002;

class Unchecked extends Error {}

/* ---------------------------------------------------------------- geometry, shared by text and boxes */

const inter = (a, b) => [
  Math.max(a[0], b[0]),
  Math.max(a[1], b[1]),
  Math.min(a[2], b[2]),
  Math.min(a[3], b[3]),
];
const empty = (box) => box[2] - box[0] <= 0 || box[3] - box[1] <= 0;

/** `samples` is [{t, texts: [{key, name, block, box, seen, offscreenOk}]}]; `box` and `seen` are [l, t, r, b]. */
function judge(samples, width, height) {
  const problems = new Map();
  const add = (id, message, t, amount, index) => {
    const found = problems.get(id);
    if (!found) {
      problems.set(id, { message, amount, spans: [[t, t, index]] });
      return;
    }
    if (amount.size > found.amount.size) found.amount = amount;
    const last = found.spans[found.spans.length - 1];
    if (index - last[2] <= 1) {
      last[1] = t;
      last[2] = index;
    } else found.spans.push([t, t, index]);
  };
  const frame = [0, 0, width, height];
  const insideOnce = new Set();
  const partly = [];
  const outside = new Map();

  samples.forEach(({ t, texts }, index) => {
    for (const text of texts) {
      const [l, top, r, b] = text.box;
      const over = [
        ["left", -l],
        ["top", -top],
        ["right", r - width],
        ["bottom", b - height],
      ].filter(([, px]) => px > SLACK);
      if (!over.length) insideOnce.add(text.key);
      else if (empty(inter(text.box, frame))) {
        const list = outside.get(text.key) ?? { name: text.name, at: [] };
        list.at.push([t, index]);
        outside.set(text.key, list);
      } else partly.push({ text, over, t, index });
    }
    for (let i = 0; i < texts.length; i += 1) {
      for (let j = i + 1; j < texts.length; j += 1) {
        const a = texts[i];
        const b = texts[j];
        if (a.block === b.block || !a.seen || !b.seen) continue;
        const both = inter(inter(a.seen, b.seen), frame);
        const w = both[2] - both[0];
        const h = both[3] - both[1];
        if (w <= SLACK || h <= SLACK) continue;
        add(
          `overlap ${a.key} ${b.key}`,
          `overlap: ${a.name} and ${b.name}`,
          t,
          { size: w * h, text: `${Math.round(w)}x${Math.round(h)} px shared` },
          index,
        );
      }
    }
  });

  for (const { text, over, t, index } of partly) {
    // A slide-in that says so is let through, but only if the text is whole inside the frame at some time.
    if (text.offscreenOk && insideOnce.has(text.key)) continue;
    const [side, px] = over.reduce((a, b) => (b[1] > a[1] ? b : a));
    add(
      `out ${text.key}`,
      `out of frame: ${text.name}`,
      t,
      { size: px, text: `${side} by ${Math.round(px)} px` },
      index,
    );
  }
  for (const [key, { name, at }] of outside) {
    if (insideOnce.has(key) || problems.has(`out ${key}`)) continue;
    for (const [t, index] of at)
      add(
        `out ${key}`,
        `never inside the frame: ${name}`,
        t,
        { size: 0, text: "wholly outside" },
        index,
      );
  }
  return [...problems.values()].map(
    ({ message, amount, spans }) =>
      `${message}; at ${spans
        .slice(0, 4)
        .map(([from, to]) =>
          from === to
            ? `${from.toFixed(2)} s`
            : `${from.toFixed(2)}-${to.toFixed(2)} s`,
        )
        .join(", ")}${spans.length > 4 ? ", ..." : ""}; ${amount.text}`,
  );
}

function report(label, problems, detail) {
  if (!problems.length) {
    console.log(`PASS ${label}: ${detail}`);
    return true;
  }
  console.log(`FAIL ${label}: ${problems.length} problem(s), ${detail}`);
  for (const problem of problems.slice(0, MAX_PROBLEMS))
    console.log(`  ${problem}`);
  if (problems.length > MAX_PROBLEMS)
    console.log(`  and ${problems.length - MAX_PROBLEMS} more`);
  return false;
}

/* ---------------------------------------------------------------- text: a page, moved through time */

/** Runs in the page before anything is read. */
function prepare() {
  const animations = new Set(document.getAnimations());
  const clips = [
    ...document.querySelectorAll("[data-start]:not([data-composition-id])"),
  ];
  window.__videoCheck = { animations, clips, ids: new WeakMap(), next: 0 };
  const root = document.querySelector("[data-composition-id]");
  const timelines = Object.values(window.__timelines ?? {});
  let end = 0;
  for (const timeline of timelines)
    end = Math.max(end, Number(timeline.duration?.()) || 0);
  for (const animation of animations) {
    const time = animation.effect?.getComputedTiming().endTime;
    if (Number.isFinite(Number(time))) end = Math.max(end, Number(time) / 1000);
  }
  return {
    declared: Number(root?.getAttribute("data-duration")) || 0,
    measured: end,
    width: Number(root?.getAttribute("data-width")) || 0,
    height: Number(root?.getAttribute("data-height")) || 0,
    canMove:
      typeof window.videoCheckSeek === "function" ||
      timelines.length > 0 ||
      animations.size > 0 ||
      clips.length > 0,
    badClips: clips.filter((clip) =>
      ["data-start", "data-duration"].some(
        (name) =>
          clip.hasAttribute(name) &&
          !Number.isFinite(Number(clip.getAttribute(name))),
      ),
    ).length,
  };
}

/** Runs in the page: move to time `t` and report every line of text that shows. */
async function textsAt(t) {
  const state = window.__videoCheck;
  if (typeof window.videoCheckSeek === "function") {
    await window.videoCheckSeek(t);
  } else {
    for (const timeline of Object.values(window.__timelines ?? {})) {
      timeline.pause();
      timeline.seek(t, false);
    }
    for (const animation of document.getAnimations())
      state.animations.add(animation);
    for (const animation of state.animations) {
      animation.pause();
      animation.currentTime = t * 1000;
    }
  }
  await new Promise((done) =>
    requestAnimationFrame(() => requestAnimationFrame(done)),
  );
  // A clip shows only inside its own window (HyperFrames' data-start and data-duration).
  const off = new Set(
    state.clips.filter((clip) => {
      const start = Number(clip.getAttribute("data-start"));
      const length = clip.hasAttribute("data-duration")
        ? Number(clip.getAttribute("data-duration"))
        : Number.POSITIVE_INFINITY;
      return t < start || t >= start + length;
    }),
  );
  const idOf = (node) => {
    if (!state.ids.has(node)) state.ids.set(node, ++state.next);
    return state.ids.get(node);
  };
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const words = node.data.replace(/\s+/g, " ").trim();
    const parent = node.parentElement;
    if (!words || !parent || parent.closest("script,style,noscript,template"))
      continue;
    if (
      !parent.checkVisibility({
        visibilityProperty: true,
        opacityProperty: true,
      })
    )
      continue;
    const style = getComputedStyle(parent);
    let opacity = 1;
    let gone = false;
    const masks = [];
    for (let el = parent; el; el = el.parentElement) {
      if (off.has(el)) gone = true;
      const own = getComputedStyle(el);
      opacity *= Number(own.opacity);
      if (
        el !== document.body &&
        el !== document.documentElement &&
        !el.hasAttribute("data-composition-id") &&
        (own.overflowX !== "visible" || own.overflowY !== "visible")
      )
        masks.push(el.getBoundingClientRect());
    }
    if (gone || opacity < 0.1) continue;
    const svg = parent.closest("svg");
    if (
      !svg &&
      /rgba\(.*,\s*0\)$|^transparent$/.test(style.color) &&
      !/text/.test(style.backgroundClip) &&
      !Number.parseFloat(style.webkitTextStrokeWidth)
    )
      continue;
    let block = svg ? (parent.closest("text") ?? parent) : parent;
    while (
      !svg &&
      block.parentElement &&
      /^(inline|contents)$/.test(getComputedStyle(block).display)
    )
      block = block.parentElement;
    const id = parent.id ? `#${parent.id}` : "";
    const kind = [...parent.classList]
      .slice(0, 2)
      .map((name) => `.${name}`)
      .join("");
    const range = document.createRange();
    range.selectNodeContents(node);
    [...range.getClientRects()].forEach((rect, line) => {
      if (rect.width <= 0 || rect.height <= 0) return;
      // The font's box is taller than its letters: a tenth is left off at the top and at the bottom.
      const trim = rect.height * 0.1;
      const box = [rect.left, rect.top + trim, rect.right, rect.bottom - trim];
      let seen = box;
      for (const mask of masks)
        seen = [
          Math.max(seen[0], mask.left),
          Math.max(seen[1], mask.top),
          Math.min(seen[2], mask.right),
          Math.min(seen[3], mask.bottom),
        ];
      // Wholly behind a mask: not on the screen at this moment.
      if (seen[2] <= seen[0] || seen[3] <= seen[1]) return;
      found.push({
        key: `${idOf(node)}.${line}`,
        name: `${parent.tagName.toLowerCase()}${id}${kind} "${words.slice(0, 40)}"`,
        block: idOf(block),
        box,
        seen,
        offscreenOk: !!parent.closest("[data-offscreen-ok]"),
      });
    });
  }
  const canvases = [...document.querySelectorAll("canvas")].filter((canvas) =>
    canvas.checkVisibility(),
  ).length;
  return { texts: found, canvases };
}

async function checkPage(file, options) {
  const { chromium } = require("playwright");
  const sizes = options.size ? [options.size] : Object.keys(SIZES);
  const browser = await chromium.launch({ headless: true });
  let passed = true;
  try {
    for (const size of sizes) {
      const [width, height] = SIZES[size];
      const context = await browser.newContext({
        viewport: { width, height },
        serviceWorkers: "block",
      });
      const page = await context.newPage();
      page.setDefaultTimeout(20_000);
      const refused = [];
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await context.route("**/*", (route) => {
        const url = route.request().url();
        if (/^(file|data|blob):/i.test(url)) return route.continue();
        refused.push(url);
        return route.abort();
      });
      await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      const about = await page.evaluate(prepare);
      if (refused.length)
        throw new Unchecked(
          `the page asks the network for ${refused[0].slice(0, 120)}; this check reaches no network, so keep every script, font and picture beside the page`,
        );
      if (errors.length)
        throw new Unchecked(`the page has a script error: ${errors[0]}`);
      if (
        about.width &&
        about.height &&
        (about.width !== width || about.height !== height)
      )
        throw new Unchecked(
          `the composition is drawn at ${about.width}x${about.height}, not ${width}x${height}; give the ${size} composition with --size ${size}`,
        );
      if (about.badClips)
        throw new Unchecked(
          "a data-start or data-duration is not a plain number of seconds",
        );
      if (!about.canMove && !options.static)
        throw new Unchecked(
          "the page's time cannot be moved (no paused timeline in window.__timelines, no CSS or web animation, no window.videoCheckSeek(seconds)); add one, or pass --static for a picture that never changes",
        );
      const duration =
        options.duration ||
        about.declared ||
        about.measured ||
        (options.static ? options.step : 0);
      if (!duration)
        throw new Unchecked("the length is unknown; pass --duration SECONDS");
      const step = Math.max(options.step, duration / MAX_SAMPLES);
      const samples = [];
      let canvases = 0;
      for (let i = 0; i * step < duration - 1e-6; i += 1) {
        const t = i * step;
        const at = await page.evaluate(textsAt, t);
        canvases = Math.max(canvases, at.canvases);
        samples.push({ t, texts: at.texts });
      }
      // Again: a script may break, or ask for a file, only at a later moment.
      if (errors.length)
        throw new Unchecked(`the page has a script error: ${errors[0]}`);
      if (refused.length)
        throw new Unchecked(
          `the page asks the network for ${refused[0].slice(0, 120)}; this check reaches no network`,
        );
      const count = new Set(samples.flatMap((s) => s.texts.map((x) => x.key)))
        .size;
      if (!count)
        throw new Unchecked(
          `no text was found at ${size} (text drawn on a canvas cannot be read here; record its boxes and use "boxes")`,
        );
      passed =
        report(
          `text ${size}`,
          judge(samples, width, height),
          `${count} line(s) of text at ${samples.length} time(s), every ${step.toFixed(2)} s`,
        ) && passed;
      if (canvases)
        console.log(
          "  note: the page has a canvas; text drawn on it was NOT checked",
        );
      await context.close();
    }
  } finally {
    await browser.close();
  }
  return passed;
}

/* ---------------------------------------------------------------- boxes: for frames drawn without a page */

function checkBoxes(file) {
  let layout;
  try {
    layout = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Unchecked(`the layout file could not be read: ${error.message}`);
  }
  const { width, height, frames } = layout ?? {};
  const size = Object.keys(SIZES).find(
    (name) => SIZES[name][0] * height === SIZES[name][1] * width && width > 0,
  );
  if (!size || !Array.isArray(frames))
    throw new Unchecked(
      "the layout needs width, height (16:9 or 9:16) and frames",
    );
  let count = 0;
  const samples = frames.map((frame) => {
    if (!Number.isFinite(frame?.t) || !Array.isArray(frame.texts))
      throw new Unchecked("each frame needs t (seconds) and texts");
    // Two texts of one name would be read as one, and never compared with each other.
    if (new Set(frame.texts.map((x) => x?.name)).size !== frame.texts.length)
      throw new Unchecked("each text of a frame needs a name of its own");
    return {
      t: frame.t,
      texts: frame.texts.map((text) => {
        const box = text?.box;
        if (
          typeof text?.name !== "string" ||
          !Array.isArray(box) ||
          box.length !== 4 ||
          !box.every(Number.isFinite)
        )
          throw new Unchecked(
            "each text needs name and box [left, top, right, bottom]",
          );
        count += 1;
        return {
          key: text.name,
          name: JSON.stringify(text.name.slice(0, 60)),
          block: text.name,
          box,
          seen: box,
          offscreenOk: text.offscreenOk === true,
        };
      }),
    };
  });
  if (!count) throw new Unchecked("the layout names no text");
  return report(
    `text ${size}`,
    judge(samples, width, height),
    `${new Set(samples.flatMap((s) => s.texts.map((x) => x.key))).size} text(s) at ${samples.length} time(s), from the boxes your drawing code gave`,
  );
}

/* ---------------------------------------------------------------- motion and sound, with ffmpeg */

function ffmpeg(args, encoding = "utf8") {
  const done = spawnSync("ffmpeg", ["-hide_banner", "-nostdin", ...args], {
    encoding,
    maxBuffer: 256 * 1024 * 1024,
    timeout: 100_000,
  });
  if (done.error || done.status !== 0) {
    const why = String(done.error?.message ?? done.stderr)
      .trim()
      .split("\n")
      .slice(-2)
      .join(" ");
    throw new Unchecked(`ffmpeg failed: ${why}`);
  }
  return done;
}

/**
 * The share of the picture that changes in the first frames. Each frame is brought to the same mean
 * brightness and contrast first, so a still card that only fades in does not count as movement.
 */
function checkMotion(file) {
  const width = 192;
  const height = 192;
  const { stdout } = ffmpeg(
    [
      "-v",
      "error",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-t",
      String(MOTION_SECONDS),
      "-vf",
      `scale=${width}:${height},format=gray`,
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    "buffer",
  );
  const length = width * height;
  const frames = [];
  for (let at = 0; at + length <= stdout.length; at += length) {
    const pixels = stdout.subarray(at, at + length);
    let sum = 0;
    for (const value of pixels) sum += value;
    const mean = sum / length;
    let squares = 0;
    for (const value of pixels) squares += (value - mean) ** 2;
    const spread = Math.sqrt(squares / length);
    // One flat colour (a black start) holds no picture to compare.
    if (spread >= 4)
      frames.push(Float32Array.from(pixels, (v) => (v - mean) / spread));
  }
  if (stdout.length < 2 * length)
    throw new Unchecked("there are not two frames to compare");
  let most = 0;
  for (const frame of frames.slice(1)) {
    let changed = 0;
    for (let i = 0; i < length; i += 1)
      if (Math.abs(frame[i] - frames[0][i]) > 0.35) changed += 1;
    most = Math.max(most, changed / length);
  }
  return report(
    "first frame moves",
    most >= MOTION_SHARE
      ? []
      : [
          `still opening: in the first ${MOTION_SECONDS} s nothing moves (a still card, a fade of one, or one flat colour)`,
        ],
    `${(most * 100).toFixed(1)}% of the picture changes in the first ${MOTION_SECONDS} s`,
  );
}

function loudness(file) {
  const { stderr } = ffmpeg([
    "-nostats",
    "-i",
    file,
    "-map",
    "0:a:0",
    "-af",
    "ebur128=peak=true",
    "-f",
    "null",
    "-",
  ]);
  const summary = stderr.slice(stderr.lastIndexOf("Summary:"));
  const integrated = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1] ?? NaN);
  const peak = /Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(summary)?.[1];
  if (!Number.isFinite(integrated) || integrated <= -69 || !peak)
    throw new Unchecked("no sound that can be measured (silent or too short)");
  return { integrated, peak: peak === "-inf" ? -Infinity : Number(peak) };
}

function soundProblems({ integrated, peak }) {
  const problems = [];
  if (Math.abs(integrated - LUFS) > LUFS_TOLERANCE)
    problems.push(
      `integrated loudness ${integrated} LUFS is not ${LUFS} plus or minus ${LUFS_TOLERANCE}`,
    );
  if (peak > PEAK) problems.push(`true peak ${peak} dBFS is over ${PEAK}`);
  return problems;
}

function reportSound(measured) {
  return report(
    "sound",
    soundProblems(measured),
    `${measured.integrated} LUFS integrated, true peak ${measured.peak} dBFS`,
  );
}

const checkSound = (file) => reportSound(loudness(file));

/**
 * Two passes of loudnorm: measure, then correct with the measured values. The encoder can raise the peak
 * again, so the encoded file is measured, and after an overshoot the second pass is made again from the
 * input with a lower peak target. A target so low that the loudness falls out of range is raised again,
 * halfway to the last one that overshot. Only a file that passes gets the output name; nothing is
 * overwritten.
 */
function level(input, output) {
  if (existsSync(output))
    throw new Unchecked(`${output} is there already: name a new file`);
  const target = (peak) => `loudnorm=I=${LUFS}:TP=${peak}:LRA=11`;
  const first = ffmpeg([
    "-nostats",
    "-i",
    input,
    "-map",
    "0:a:0",
    "-af",
    `${target(PEAK_AIM)}:print_format=json`,
    "-f",
    "null",
    "-",
  ]).stderr;
  const found = JSON.parse(
    first.slice(first.lastIndexOf("{"), first.lastIndexOf("}") + 1),
  );
  const values = `measured_I=${found.input_i}:measured_TP=${found.input_tp}:measured_LRA=${found.input_lra}:measured_thresh=${found.input_thresh}:offset=${found.target_offset}:linear=true`;
  const video = /\.(mp4|mov|mkv|webm)$/i.test(output);
  // Beside the output, with its name, so that ffmpeg picks the same format; removed whatever happens.
  const work = mkdtempSync(join(dirname(output), ".level-"));
  try {
    const made = join(work, basename(output));
    let aim = PEAK_AIM;
    let tooHigh;
    let tooLow;
    for (let attempt = 1; ; attempt += 1) {
      ffmpeg([
        "-v",
        "error",
        "-y",
        "-i",
        input,
        ...(video ? ["-map", "0:v?", "-c:v", "copy"] : ["-vn"]),
        "-map",
        "0:a:0",
        "-af",
        `${target(aim)}:${values}`,
        "-ar",
        "48000",
        ...(/\.(mp4|mov|m4a)$/i.test(output) ? ["-b:a", "192k"] : []),
        made,
      ]);
      const measured = loudness(made);
      if (!soundProblems(measured).length) {
        copyFileSync(made, output, constants.COPYFILE_EXCL);
        return reportSound(measured);
      }
      const over = measured.peak > PEAK;
      // Without an overshoot before it, a file that misses the loudness is not helped by another target.
      let next = aim;
      if (over) {
        tooHigh = aim;
        next =
          tooLow === undefined
            ? aim - (measured.peak - PEAK) - PEAK_SPARE
            : (tooHigh + tooLow) / 2;
      } else if (tooHigh !== undefined) {
        tooLow = aim;
        next = (tooHigh + tooLow) / 2;
      }
      next = Math.max(PEAK_FLOOR, Number(next.toFixed(2)));
      if (next === aim || attempt === LEVEL_TRIES) {
        const passed = reportSound(measured);
        console.log(`  ${output} was not written (${attempt} attempt(s))`);
        return passed;
      }
      console.log(
        `  note: attempt ${attempt} gave ${measured.integrated} LUFS, peak ${measured.peak} dBFS; again with a peak target of ${next}`,
      );
      aim = next;
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/* ---------------------------------------------------------------- the command line */

const USAGE =
  "use: video-check.cjs text PAGE.html [--size 16:9|9:16] [--duration S] [--step S] [--static] | boxes LAYOUT.json | motion VIDEO | sound FILE | level IN OUT";

function parse(argv) {
  const options = { step: 0.25, duration: 0, size: "", static: false };
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const word = argv[i];
    if (word === "--static") options.static = true;
    else if (word === "--size") {
      options.size = argv[++i];
      if (!SIZES[options.size]) throw new Unchecked("--size is 16:9 or 9:16");
    } else if (word === "--duration" || word === "--step") {
      const value = Number(argv[++i]);
      if (!(value > 0)) throw new Unchecked(`${word} needs seconds over 0`);
      options[word.slice(2)] = value;
    } else rest.push(word);
  }
  return { options, rest };
}

async function main() {
  const { options, rest } = parse(process.argv.slice(2));
  const [command, ...files] = rest;
  const wanted = command === "level" ? 2 : 1;
  if (
    !["text", "boxes", "motion", "sound", "level"].includes(command) ||
    files.length !== wanted
  )
    throw new Unchecked(USAGE);
  // Whole paths, so that a name that starts with "-" or holds ":" is a file and not an option or a protocol.
  const [first, second] = files.map((file) => resolve(file));
  if (!existsSync(first)) throw new Unchecked(`no file ${files[0]}`);
  if (command === "text") return checkPage(first, options);
  if (command === "boxes") return checkBoxes(first);
  if (command === "motion") return checkMotion(first);
  if (command === "sound") return checkSound(first);
  return level(first, second);
}

main().then(
  (passed) => {
    process.exitCode = passed ? 0 : 1;
  },
  (error) => {
    console.log(`NOT CHECKED: ${String(error.message).split("\n")[0]}`);
    process.exitCode = 2;
  },
);
