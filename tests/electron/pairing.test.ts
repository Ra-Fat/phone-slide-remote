import assert from "node:assert/strict";
import test from "node:test";
import { createPairingCode, isCorrectCode } from "../../src/electron/phone/pairing.ts";

test("every pairing code is new, long and safe in a link", () => {
  const codes = new Set(Array.from({ length: 1000 }, createPairingCode));
  assert.equal(codes.size, 1000);
  for (const code of codes) assert.match(code, /^[\w-]{22}$/);
});

test("only the exact code is correct", () => {
  const code = createPairingCode();
  assert.equal(isCorrectCode(code, code), true);
  for (const wrong of ["", code.slice(1), code + "a", createPairingCode()]) {
    assert.equal(isCorrectCode(code, wrong), false);
  }
});
