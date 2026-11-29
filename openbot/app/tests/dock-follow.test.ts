import { expect, test } from "bun:test";
import {
  AT_BOTTOM_PX,
  dockScrollDelta,
} from "@/components/channels/dock-follow";

/** D237: what a reader at the bottom is moved by when the composer dock changes height. */

test("a reader at the bottom follows a dock that grows", () => {
  expect(dockScrollDelta(0, 72, 267)).toBe(195);
  expect(dockScrollDelta(AT_BOTTOM_PX, 72, 100)).toBe(28);
});

test("a dock that shrinks moves nobody: the browser clamps a reader at the bottom itself", () => {
  expect(dockScrollDelta(0, 267, 72)).toBe(0);
});

test("a reader who scrolled up is not moved either way", () => {
  expect(dockScrollDelta(AT_BOTTOM_PX + 1, 72, 267)).toBe(0);
  expect(dockScrollDelta(400, 267, 72)).toBe(0);
});

test("an unchanged dock moves nobody", () => {
  expect(dockScrollDelta(0, 72, 72)).toBe(0);
});
