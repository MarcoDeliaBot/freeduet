import {
  PAGE_MARK_MESSAGE,
  type PageMark,
  readPageMark,
} from "@openbot/shared/page-mark";

/*
 * "Mark a problem" (docs/M1_PLAN.md, D415): the app's own small script, put in the previewed page only
 * while point mode is on, and the one place that reads what the frame sends back.
 *
 * THE SCRIPT RUNS BEFORE THE PAGE'S OWN, so its listeners come first: a click selects and draws an
 * outline, and the page never hears of it. It adds nothing to the frame's permissions: the sandbox
 * stays `allow-scripts`, so all it can do is send a message to the app.
 *
 * THE FRAME IS UNTRUSTED ALL THE SAME. The page shares the frame with the script and can send any
 * message itself. A message counts only from that frame's own window, from an opaque origin, with the
 * word of this load (which the script takes out of the document before the page runs), and its fields
 * are checked and cut (`@openbot/shared/page-mark`). Even so it is information about a page, shown to
 * the person before it is sent and never put in the words they typed.
 */

export function markerScript(nonce: string): string {
  return `(function () {
"use strict";
var host = window.parent;
var send = host.postMessage.bind(host);
var NONCE = ${JSON.stringify(nonce)};
var TYPE = ${JSON.stringify(PAGE_MARK_MESSAGE)};
var me = document.currentScript;
if (me) me.remove();
var chosen = null;
var outline = null;
function stop(event) {
  event.stopImmediatePropagation();
  if (event.cancelable) event.preventDefault();
}
function hush(event) {
  event.stopImmediatePropagation();
}
function path(element) {
  var parts = [];
  while (element && element !== document.documentElement && parts.length < 8) {
    var name = element.tagName.toLowerCase();
    if (element.id) {
      parts.unshift(name + "#" + element.id);
      break;
    }
    var position = 1;
    var sibling = element;
    while ((sibling = sibling.previousElementSibling)) {
      if (sibling.tagName === element.tagName) position += 1;
    }
    parts.unshift(name + ":nth-of-type(" + position + ")");
    element = element.parentElement;
  }
  return parts.join(" > ");
}
function place() {
  if (!chosen || !outline) return;
  var box = chosen.getBoundingClientRect();
  outline.style.left = box.left + "px";
  outline.style.top = box.top + "px";
  outline.style.width = box.width + "px";
  outline.style.height = box.height + "px";
}
function select(element) {
  chosen = element;
  if (!outline) {
    outline = document.createElement("div");
    outline.setAttribute("data-freeduet-outline", "");
    outline.style.cssText = "position:fixed!important;pointer-events:none!important;z-index:2147483647!important;box-sizing:border-box!important;border:3px solid #7c3aed!important;box-shadow:0 0 0 2px #fff!important;margin:0!important;";
  }
  document.documentElement.appendChild(outline);
  place();
  var box = element.getBoundingClientRect();
  var named = element.closest("[data-part]");
  var words = element.innerText || element.textContent || element.getAttribute("alt") || element.getAttribute("aria-label") || element.getAttribute("value") || "";
  send({
    type: TYPE,
    nonce: NONCE,
    cssPath: path(element).slice(0, 600),
    tag: element.tagName.toLowerCase(),
    text: String(words).trim().slice(0, 300),
    part: named ? String(named.getAttribute("data-part")).slice(0, 200) : null,
    box: { x: box.left, y: box.top, width: box.width, height: box.height },
    frame: { width: window.innerWidth, height: window.innerHeight }
  }, "*");
}
window.addEventListener("click", function (event) {
  stop(event);
  if (!event.isTrusted) return;
  var target = event.composedPath()[0];
  if (target && target.nodeType !== 1) target = target.parentElement;
  if (target) select(target);
}, true);
["auxclick", "dblclick", "contextmenu", "submit", "dragstart", "mousedown", "mouseup"].forEach(function (type) {
  window.addEventListener(type, stop, true);
});
["pointerdown", "pointerup", "touchstart", "touchend", "keydown", "keyup", "keypress", "input", "change"].forEach(function (type) {
  window.addEventListener(type, hush, true);
});
window.addEventListener("scroll", place, true);
window.addEventListener("resize", place);
})();`;
}

/** The element the frame selected, or null when the message is not one to believe. */
export function acceptFrameMessage(
  event: Pick<MessageEvent, "data" | "origin" | "source">,
  frame: HTMLIFrameElement | null,
  nonce: string,
): PageMark | null {
  const box = frame?.contentWindow;
  // Only that frame's window, and only while it holds a closed page: its origin is opaque.
  if (!box || event.source !== box || event.origin !== "null") return null;
  return readPageMark(event.data, nonce);
}
