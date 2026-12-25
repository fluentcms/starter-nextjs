import assert from "node:assert/strict";
import { test } from "node:test";
import { forEachLimited } from "../lib/concurrency";

test("every item runs, and no more than the limit at once", async () => {
  let running = 0;
  let most = 0;
  const done: number[] = [];
  await forEachLimited([1, 2, 3, 4, 5, 6, 7], 3, async (item) => {
    most = Math.max(most, ++running);
    await new Promise(setImmediate);
    running--;
    done.push(item);
  });
  assert.equal(most, 3);
  assert.deepEqual(done.sort(), [1, 2, 3, 4, 5, 6, 7]);
  await forEachLimited([], 3, () => assert.fail());
});

test("a failure is thrown", async () => {
  await assert.rejects(forEachLimited([1, 2], 1, async () => Promise.reject(new Error("no"))), /no/);
});
