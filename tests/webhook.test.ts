import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { checkSignatureHeader, matchesSignature, parseSignature, toleranceSeconds } from "../lib/webhook";

const secret = "a test secret";
const body = Buffer.from('{"event":"ping"}');
const now = 1_798_100_000;

function sign(timestamp: number, key = secret, bytes: Uint8Array = body): string {
  return createHmac("sha256", key).update(`${timestamp}.`).update(bytes).digest("hex");
}

function matches(header: string, bytes: Uint8Array = body, key = secret): boolean {
  const signature = parseSignature(header);
  assert.ok(signature);
  return matchesSignature(signature, bytes, key);
}

test("a signature over the timestamp and the body matches", () => {
  assert.equal(matches(`t=${now},v1=${sign(now)}`), true);
  assert.equal(matches(`t=${now},v1=${sign(now).toUpperCase()}`), true);
});

test("one of two signatures is enough, so a secret can be rotated", () => {
  assert.equal(matches(`t=${now},v1=${sign(now, "old secret")},v1=${sign(now)}`), true);
});

test("another body, timestamp or secret does not match", () => {
  assert.equal(matches(`t=${now},v1=${sign(now)}`, Buffer.from('{"event":"pong"}')), false);
  assert.equal(matches(`t=${now + 1},v1=${sign(now)}`), false);
  assert.equal(matches(`t=${now},v1=${sign(now, "other")}`), false);
  assert.equal(matches(`t=${now},v1=${sign(now, "")}`, body, ""), false);
});

test("a malformed header is refused", () => {
  const good = sign(now);
  const headers = [
    null,
    "",
    good,
    `t=${now}`,
    `v1=${good}`,
    `t=${now},v1=${good.slice(1)}`,
    `t=${now},v1=${"z".repeat(64)}`,
    `t=-1,v1=${good}`,
    `t=${now},t=${now},v1=${good}`,
    `t=${now},v1=${good},v2=${good}`,
    `t=${now}${`,v1=${good}`.repeat(8)}`,
  ];
  for (const header of headers) {
    assert.deepEqual(checkSignatureHeader(header, now), { refused: "malformed" }, String(header));
  }
});

test("a signature is stale past the tolerance on either side", () => {
  const header = `t=${now},v1=${sign(now)}`;
  assert.ok("signature" in checkSignatureHeader(header, now + toleranceSeconds));
  assert.ok("signature" in checkSignatureHeader(header, now - toleranceSeconds));
  assert.deepEqual(checkSignatureHeader(header, now + toleranceSeconds + 1), { refused: "stale" });
  assert.deepEqual(checkSignatureHeader(header, now - toleranceSeconds - 1), { refused: "stale" });
});
