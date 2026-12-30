#!/usr/bin/env node
/*
 * diagram (D439, docs/M1_PLAN.md section 370): a diagram as one HTML file, from a short list of facts. Ours.
 * It needs Node, and `playwright` with its Chromium for the check, all already in the computer image. The page
 * it writes holds no script and asks for nothing over the network.
 *
 *   node diagram.cjs make FACTS.json OUT.html     write the page, then check it
 *   node diagram.cjs check PAGE.html              check a page at computer and phone width
 *
 * Exit 0: PASS. Exit 1: FAIL. Exit 2: wrong facts or nothing could be checked, which is never a pass.
 */
const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { dirname, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const WIDTHS = [
  ["computer", 1440, 900],
  ["phone", 390, 844],
];
/** The smallest text a page may show, in CSS pixels. */
const SMALLEST_TEXT = 12;
const MAX_ACTORS = 6;
const CHANGES = ["added", "changed", "removed"];

class Wrong extends Error {}

/* ---------------------------------------------------------------- the facts */

const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

/** An object with these keys only, so that a misspelled fact is refused and never dropped in silence. */
function object(value, where, required, optional = []) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Wrong(`${where} must be an object`);
  for (const key of Object.keys(value))
    if (!required.includes(key) && !optional.includes(key))
      throw new Wrong(`${where} has an unknown key "${key}"`);
  for (const key of required)
    if (value[key] === undefined || value[key] === "")
      throw new Wrong(`${where} needs "${key}"`);
  for (const [key, item] of Object.entries(value))
    if (
      typeof item !== "string" &&
      ![
        "layers",
        "items",
        "links",
        "steps",
        "branches",
        "actors",
        "messages",
        "events",
        "notes",
        "reply",
      ].includes(key)
    )
      throw new Wrong(`${where}: "${key}" must be text`);
  return value;
}

function list(value, where) {
  if (!Array.isArray(value) || !value.length)
    throw new Wrong(`${where} must be a list with at least one entry`);
  return value;
}

/** The small label of an entry that a change added, changed or removed. `mark` is its wording. */
function badge(entry, where) {
  if (entry.change === undefined) {
    if (entry.mark !== undefined)
      throw new Wrong(`${where}: "mark" needs "change"`);
    return "";
  }
  if (!CHANGES.includes(entry.change))
    throw new Wrong(`${where}: "change" is one of ${CHANGES.join(", ")}`);
  return ` <span class="badge ${entry.change}">${escapeHtml(entry.mark ?? entry.change)}</span>`;
}

const detail = (entry) =>
  entry.detail ? `<p class="detail">${escapeHtml(entry.detail)}</p>` : "";

function box(entry, where, tag = "div") {
  return (
    `<${tag} class="box${entry.change ? ` is-${entry.change}` : ""}">` +
    `<p class="name">${escapeHtml(entry.name)}${badge(entry, where)}</p>${detail(entry)}</${tag}>`
  );
}

const arrow = (label) =>
  `<p class="arrow"><span aria-hidden="true">&darr;</span>${label ? ` <span>${escapeHtml(label)}</span>` : ""}</p>`;

/* ---------------------------------------------------------------- the five kinds */

function architecture(facts) {
  const names = new Map();
  const layers = list(facts.layers, "layers").map((layer, i) => {
    const where = `layers[${i}]`;
    object(layer, where, ["items"], ["name"]);
    return list(layer.items, `${where}.items`).map((item, j) => {
      const at = `${where}.items[${j}]`;
      object(item, at, ["id", "name"], ["detail", "change", "mark"]);
      if (names.has(item.id))
        throw new Wrong(`${at}: the id "${item.id}" is used twice`);
      names.set(item.id, { name: item.name, layer: i });
      return box(item, at);
    });
  });
  // Each connection is written out under the layer it starts from, so no line ever crosses a box.
  const after = layers.map(() => []);
  (facts.links === undefined ? [] : list(facts.links, "links")).forEach(
    (link, i) => {
      const where = `links[${i}]`;
      object(link, where, ["from", "to"], ["label", "change", "mark"]);
      for (const end of [link.from, link.to])
        if (!names.has(end))
          throw new Wrong(`${where}: no item has the id "${end}"`);
      after[names.get(link.from).layer].push(
        `<li>${escapeHtml(names.get(link.from).name)} <b>&rarr;</b> ${escapeHtml(names.get(link.to).name)}` +
          `${link.label ? `: ${escapeHtml(link.label)}` : ""}${badge(link, where)}</li>`,
      );
    },
  );
  return layers
    .map((items, i) => {
      const name = facts.layers[i].name;
      const links = after[i].length
        ? `<ul class="links">${after[i].join("")}</ul>`
        : "";
      return (
        `<section class="layer" data-part="layer-${i + 1}">${name ? `<h2>${escapeHtml(name)}</h2>` : ""}` +
        `<div class="row">${items.join("")}</div></section>${links}`
      );
    })
    .join("\n");
}

/** A flow and a data flow: steps from top to bottom; `then` is what the arrow to the next step carries. */
function flow(facts) {
  const steps = list(facts.steps, "steps");
  return `<ol class="flow">${steps
    .map((step, i) => {
      const where = `steps[${i}]`;
      object(
        step,
        where,
        ["name"],
        ["detail", "change", "mark", "then", "branches"],
      );
      const branches =
        step.branches === undefined
          ? ""
          : `<ul class="branches">${list(step.branches, `${where}.branches`)
              .map((branch, j) => {
                const at = `${where}.branches[${j}]`;
                object(
                  branch,
                  at,
                  ["when", "name"],
                  ["detail", "change", "mark"],
                );
                return `<li><p class="when">${escapeHtml(branch.when)}</p>${box(branch, at)}</li>`;
              })
              .join("")}</ul>`;
      const last = i === steps.length - 1;
      if (last && step.then !== undefined)
        throw new Wrong(`${where}: the last step has no next step for "then"`);
      return `<li data-part="step-${i + 1}">${box(step, where)}${branches}${last ? "" : arrow(step.then)}</li>`;
    })
    .join("\n")}</ol>`;
}

function sequence(facts) {
  const actors = list(facts.actors, "actors");
  if (actors.length < 2 || actors.length > MAX_ACTORS)
    throw new Wrong(`a sequence has 2 to ${MAX_ACTORS} actors`);
  if (actors.some((a) => typeof a !== "string" || !a))
    throw new Wrong("actors are names");
  if (new Set(actors).size !== actors.length)
    throw new Wrong("actors: a name is used twice");
  const column = (name, where) => {
    const at = actors.indexOf(name);
    if (at < 0) throw new Wrong(`${where}: "${name}" is not an actor`);
    return at + 1;
  };
  const messages = list(facts.messages, "messages").map((message, i) => {
    const where = `messages[${i}]`;
    object(
      message,
      where,
      ["from", "to", "text"],
      ["detail", "reply", "change", "mark"],
    );
    if (message.reply !== undefined && typeof message.reply !== "boolean")
      throw new Wrong(`${where}: "reply" is true or false`);
    const from = column(message.from, where);
    const to = column(message.to, where);
    const [left, right] = [Math.min(from, to), Math.max(from, to)];
    const kind = [
      from === to ? "self" : to > from ? "forward" : "back",
      message.reply ? "reply" : "",
    ].join(" ");
    return (
      `<li class="${kind}" data-part="message-${i + 1}" style="--left:${left};--right:${right + 1};--span:${right - left + 1}">` +
      `<div class="message"><p class="who">${escapeHtml(message.from)} &rarr; ${escapeHtml(message.to)}</p>` +
      `<p class="name">${i + 1}. ${escapeHtml(message.text)}${badge(message, where)}</p>${detail(message)}` +
      `<p class="line" aria-hidden="true"></p></div></li>`
    );
  });
  return (
    `<div class="sequence" style="--actors:${actors.length}">` +
    `<div class="actors" aria-hidden="true">${actors.map((a) => `<p>${escapeHtml(a)}</p>`).join("")}</div>` +
    `<ol>${messages.join("\n")}</ol></div>`
  );
}

function timeline(facts) {
  return `<ol class="timeline">${list(facts.events, "events")
    .map((event, i) => {
      const where = `events[${i}]`;
      object(event, where, ["when", "name"], ["detail", "change", "mark"]);
      return `<li data-part="event-${i + 1}"><p class="when">${escapeHtml(event.when)}</p>${box(event, where)}</li>`;
    })
    .join("\n")}</ol>`;
}

const KINDS = {
  architecture: [architecture, ["layers"], ["links"]],
  flow: [flow, ["steps"], []],
  dataflow: [flow, ["steps"], []],
  sequence: [sequence, ["actors", "messages"], []],
  timeline: [timeline, ["events"], []],
};

/* ---------------------------------------------------------------- the page */

const STYLE = `
*{box-sizing:border-box;margin:0;padding:0}
body{font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;background:#f5f5f7;color:#1d1d1f;overflow-wrap:anywhere}
main{max-width:1040px;margin:0 auto;padding:24px 16px 40px}
h1{font-size:28px;line-height:1.2}
h2{font-size:14px;color:#55555a;margin-bottom:8px}
ul,ol{list-style:none}
.summary{margin-top:8px;color:#424245}
.diagram{margin-top:24px}
.box{background:#fff;border:1px solid #c7c7cc;border-radius:12px;padding:12px 16px;min-width:0}
.name{font-weight:600}
.detail{font-size:14px;color:#55555a;margin-top:4px}
.badge{display:inline-block;font-size:12px;font-weight:600;border-radius:6px;padding:0 6px;border:1px solid}
.added{color:#11602b}.changed{color:#8a4b00}.removed{color:#a1141c}
.is-added{border:2px solid #11602b}.is-changed{border:2px solid #8a4b00}.is-removed{border:2px dashed #a1141c}
.layer{background:#ebebf0;border-radius:16px;padding:12px}
.row{display:flex;flex-wrap:wrap;gap:12px}
.row>.box{flex:1 1 220px}
.links{padding:12px 0;text-align:center;font-size:14px}
.links li{margin-top:4px}
.flow>li>.box{max-width:560px;margin:0 auto;text-align:center}
.arrow{text-align:center;padding:8px 0;font-size:14px;color:#424245}
.branches{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:720px;margin:12px auto 0;border-top:2px solid #c7c7cc;padding-top:8px}
.branches>li{flex:1 1 220px;max-width:340px;min-width:0}
.when{font-size:14px;font-weight:600;color:#0a4ea3;margin-bottom:4px}
.sequence .actors{display:none}
.sequence ol>li{margin-top:12px}
.message{background:#fff;border:1px solid #c7c7cc;border-radius:12px;padding:12px 16px}
.who{font-size:14px;color:#0a4ea3;font-weight:600}
.line{display:none}
.timeline{border-left:3px solid #c7c7cc;margin-left:6px}
.timeline>li{position:relative;padding:0 0 20px 20px}
.timeline>li::before{content:"";position:absolute;left:-8px;top:4px;width:13px;height:13px;border-radius:50%;background:#0a4ea3}
.notes{margin-top:24px;font-size:14px;color:#424245}
.notes li{margin-top:4px}
@media (min-width:720px){
 .sequence .actors,.sequence ol>li{display:grid;grid-template-columns:repeat(var(--actors),minmax(0,1fr))}
 .actors p{margin:0 4px;background:#fff;border:1px solid #c7c7cc;border-radius:10px;padding:8px;text-align:center;font-weight:600}
 .sequence ol{background-image:linear-gradient(90deg,transparent calc(50% - 1px),#c7c7cc calc(50% - 1px),#c7c7cc calc(50% + 1px),transparent calc(50% + 1px));background-size:calc(100% / var(--actors)) 100%;padding:4px 0}
 .sequence .message{grid-column:var(--left)/var(--right);background:none;border:0;border-radius:0;padding:2px 0;text-align:center}
 .sequence .message>.name,.sequence .message>.detail{width:fit-content;max-width:calc(100% - 16px);margin-inline:auto;padding:0 6px;background:#f5f5f7}
 .who{display:none}
 .line{display:block;position:relative;border-top:2px solid #1d1d1f;margin:8px calc(50% / var(--span)) 4px}
 .reply .line{border-top-style:dashed}
 .line::after{content:"";position:absolute;top:-7px;right:0;border:6px solid transparent;border-left-color:#1d1d1f;border-right:0}
 .back .line::after{right:auto;left:0;border-left:0;border-right:6px solid #1d1d1f}
 .self .line{display:none}
}
@media print{body{background:#fff}.box,.message{break-inside:avoid}}
`;

/** The whole page. Throws `Wrong` when the facts are not complete or not understood. */
function page(facts) {
  if (!facts || typeof facts !== "object")
    throw new Wrong("the facts must be an object");
  const kind = Object.hasOwn(KINDS, facts.type) ? KINDS[facts.type] : undefined;
  if (!kind)
    throw new Wrong(`"type" is one of ${Object.keys(KINDS).join(", ")}`);
  const [draw, required, optional] = kind;
  object(
    facts,
    "the facts",
    ["type", "title", ...required],
    ["summary", "lang", "notes", ...optional],
  );
  const notes =
    facts.notes === undefined
      ? ""
      : `<ul class="notes" data-part="notes">${list(facts.notes, "notes")
          .map((note) => {
            if (typeof note !== "string") throw new Wrong("notes are text");
            return `<li>${escapeHtml(note)}</li>`;
          })
          .join("")}</ul>`;
  return `<!doctype html>
<html lang="${escapeHtml(facts.lang ?? "en")}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(facts.title)}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<header data-part="title"><h1>${escapeHtml(facts.title)}</h1>${facts.summary ? `<p class="summary">${escapeHtml(facts.summary)}</p>` : ""}</header>
<div class="diagram" data-part="diagram">
${draw(facts)}
</div>
${notes}
</main>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- the check */

/** Runs in the page: what a reader at this width would meet. */
function inspect(smallest) {
  const problems = [];
  const root = document.documentElement;
  const width = root.clientWidth;
  if (root.scrollWidth > width + 1)
    problems.push(
      `the page scrolls sideways by ${root.scrollWidth - width} px`,
    );
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let shown = 0;
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const element = node.parentElement;
    const words = node.textContent.trim();
    if (!words || element.closest("script,style")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    if (!rects.length || getComputedStyle(element).visibility === "hidden")
      continue;
    shown += 1;
    const name = `"${words.slice(0, 40)}"`;
    const size = Number.parseFloat(getComputedStyle(element).fontSize);
    if (size < smallest) problems.push(`text of ${size} px: ${name}`);
    if (rects.some((r) => r.left < -1 || r.right > width + 1))
      problems.push(`text out of the page: ${name}`);
    for (let up = element; up && up !== document.body; up = up.parentElement) {
      const style = getComputedStyle(up);
      if (style.overflowX === "visible" && style.overflowY === "visible")
        continue;
      const frame = up.getBoundingClientRect();
      const scrolls = [style.overflowX, style.overflowY].some((value) =>
        ["auto", "scroll"].includes(value),
      );
      if (
        !scrolls &&
        rects.some(
          (r) => r.right > frame.right + 1 || r.bottom > frame.bottom + 1,
        )
      )
        problems.push(`text cut off: ${name}`);
    }
  }
  if (!shown) problems.push("the page shows no text");
  return { problems, texts: shown };
}

async function check(path) {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    console.log("NOT CHECKED: playwright is not installed here");
    return 2;
  }
  const url = pathToFileURL(resolve(path)).href;
  readFileSync(path); // a missing file is said as such, not as a browser error
  const browser = await chromium.launch();
  let failed = false;
  try {
    for (const [name, width, height] of WIDTHS) {
      // No script runs and nothing leaves: every request but the file itself is stopped and counted.
      const context = await browser.newContext({
        viewport: { width, height },
        javaScriptEnabled: false,
      });
      const asked = [];
      await context.route("**/*", (route) => {
        const target = route.request().url();
        if (target === url) return route.continue();
        asked.push(target.slice(0, 80));
        return route.abort();
      });
      const tab = await context.newPage();
      // A content policy stops a request before it is made: the browser says so on the console.
      tab.on("console", (message) => {
        if (/Content Security Policy/i.test(message.text()))
          asked.push("one blocked by the page's content policy");
      });
      await tab.goto(url, { waitUntil: "load" });
      const found = await tab.evaluate(inspect, SMALLEST_TEXT);
      const problems = [
        ...found.problems,
        ...asked.map((target) => `asks for another address: ${target}`),
      ];
      failed ||= problems.length > 0;
      console.log(
        `${problems.length ? "FAIL" : "PASS"} ${name} (${width} px): ${found.texts} texts, ${problems.length} problem(s)`,
      );
      for (const problem of problems.slice(0, 20)) console.log(`  ${problem}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  if (!failed)
    console.log(
      "This checks the layout and the requests, not whether the facts are right.",
    );
  return failed ? 1 : 0;
}

async function main([command, input, output]) {
  if (command === "make" && input && output) {
    const html = page(JSON.parse(readFileSync(input, "utf8")));
    mkdirSync(dirname(resolve(output)), { recursive: true });
    writeFileSync(output, html);
    console.log(`written: ${output}`);
    return check(output);
  }
  if (command === "check" && input && !output) return check(input);
  console.log(
    "usage: node diagram.cjs make FACTS.json OUT.html | check PAGE.html",
  );
  return 2;
}

module.exports = { page };

if (require.main === module)
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.log(`NOT CHECKED: ${error.message.split("\n")[0]}`);
      process.exitCode = 2;
    },
  );
