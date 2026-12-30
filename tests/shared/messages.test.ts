import assert from "node:assert/strict";
import test from "node:test";
import { ACTIONS } from "../../src/shared/actions.ts";
import { parsePcMessage, parsePhoneMessage } from "../../src/shared/messages.ts";

test("a hello keeps only the known fields", () => {
  assert.deepEqual(parsePhoneMessage('{"type":"hello","code":"abc","extra":1}'), { type: "hello", code: "abc" });
});

test("resume keys must be text", () => {
  assert.deepEqual(parsePhoneMessage('{"type":"hello","code":"a","resumeKey":"b"}'), { type: "hello", code: "a", resumeKey: "b" });
  assert.deepEqual(parsePhoneMessage('{"type":"hello","code":"a","resumeKey":1}'), { type: "hello", code: "a" });
});

test("only listed actions are accepted", () => {
  assert.deepEqual([...ACTIONS], ["slide.next", "slide.back", "slide.black"]);
  for (const action of ACTIONS) {
    assert.deepEqual(parsePhoneMessage(JSON.stringify({ type: "action", action })), { type: "action", action });
  }
  for (const action of ["slide.exit", "SLIDE.NEXT", "right", "", 1, null, ["slide.next"], "toString"]) {
    assert.equal(parsePhoneMessage(JSON.stringify({ type: "action", action })), null, String(action));
  }
});

test("unknown or broken phone messages are ignored", () => {
  for (const text of ["", "hi", "null", "[]", "1", "{}", '{"type":"hello"}', '{"type":"hello","code":5}',
    '{"type":"run","command":"calc"}', '{"type":"key","code":"F4"}']) {
    assert.equal(parsePhoneMessage(text), null, text);
  }
});

test("the phone only accepts known statuses", () => {
  assert.deepEqual(parsePcMessage('{"type":"status","status":"connected"}'), { type: "status", status: "connected" });
  assert.equal(parsePcMessage('{"type":"status","status":"hacked"}'), null);
  assert.equal(parsePcMessage('{"status":"connected"}'), null);
});
