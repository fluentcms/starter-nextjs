import assert from "node:assert/strict";
import { test } from "node:test";
import { FluentCmsProblem } from "@fluentcms/client";
import { isRefused, parseSession } from "../lib/preview";

const session = { token: "header.payload.signature", id: "01a2a8fb-7f90-796d-a233-c171ba9288d2", locale: "en" };

test("a session is read, with its id in lower case", () => {
  assert.deepEqual(parseSession(session), session);
  assert.deepEqual(parseSession({ ...session, id: session.id.toUpperCase() }), session);
});

test("a malformed session is refused", () => {
  const changes = [
    { token: undefined },
    { token: "short" },
    { token: "a token with spaces in it" },
    { token: "line\r\nbreak-in-a-token" },
    { token: "a".repeat(4096) },
    { id: "7" },
    { id: `${session.id}/..` },
    { id: undefined },
    { locale: "de" },
    { locale: "EN" },
    { locale: undefined },
  ];
  for (const change of changes) {
    assert.equal(parseSession({ ...session, ...change }), null, JSON.stringify(change));
  }
});

test("only an answer about the token or its entry ends the preview", () => {
  const problem = (status: number, code?: string) => new FluentCmsProblem(status, { code });
  for (const refusal of [problem(401), problem(403), problem(404, "FCMS3104"), problem(400, "FCMS3028"), problem(400, "FCMS3030")]) {
    assert.equal(isRefused(refusal), true, `${refusal.status} ${refusal.code}`);
  }
  for (const fault of [problem(404), problem(400), problem(400, "FCMS2207"), problem(500), problem(503), new TypeError("fetch failed")]) {
    assert.equal(isRefused(fault), false, fault.message);
  }
});
