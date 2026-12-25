import assert from "node:assert/strict";
import { test } from "node:test";
import { retrying } from "../lib/retry";

function host(...answers: [status: number, retryAfter?: string][]) {
  let sent = 0;
  const send = async () => {
    const [status, retryAfter] = answers[Math.min(sent++, answers.length - 1)];
    return new Response("{}", { status, headers: retryAfter === undefined ? {} : { "Retry-After": retryAfter } });
  };
  return { read: retrying(send as typeof fetch), sent: () => sent };
}

test("a read the host was too busy for is sent again", async () => {
  for (const status of [429, 503]) {
    const { read, sent } = host([status, "0"], [200]);
    assert.equal((await read("http://cms")).status, 200);
    assert.equal(sent(), 2);
  }
});

test("the third refusal is the answer", async () => {
  const { read, sent } = host([429, "0"]);
  assert.equal((await read("http://cms")).status, 429);
  assert.equal(sent(), 3);
});

test("a long wait and any other status are not retried", async () => {
  for (const answer of [[429, "60"], [500], [404], [200]] as [number, string?][]) {
    const { read, sent } = host(answer);
    assert.equal((await read("http://cms")).status, answer[0]);
    assert.equal(sent(), 1);
  }
});

test("the client's timeout ends the wait", async () => {
  const { read, sent } = host([503, "5"], [200]);
  await assert.rejects(read("http://cms", { signal: AbortSignal.timeout(20) }));
  assert.equal(sent(), 1);
});
