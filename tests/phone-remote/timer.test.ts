import assert from "node:assert/strict";
import test from "node:test";
import { elapsedMs, formatTime, newTimer, toggleTimer } from "../../src/phone-remote/timer.ts";

test("the timer starts, pauses and continues", () => {
  let timer = toggleTimer(newTimer, 1000);
  assert.equal(elapsedMs(timer, 4000), 3000);
  timer = toggleTimer(timer, 5000);
  assert.equal(elapsedMs(timer, 99_000), 4000);
  timer = toggleTimer(timer, 100_000);
  assert.equal(elapsedMs(timer, 101_000), 5000);
});

test("times are easy to read", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(765_999), "12:45");
  assert.equal(formatTime(3_600_000), "1:00:00");
});
