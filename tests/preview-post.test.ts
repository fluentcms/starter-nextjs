import assert from "node:assert/strict";
import { test } from "node:test";
import { isFramed, readPostedToken } from "../lib/preview-post";

const address = "https://site.example.test/api/preview?token=posted";
const token = "header.payload.signature";
const form = "application/x-www-form-urlencoded";

const post = (body: BodyInit, contentType: string = form) => new Request(address, { method: "POST", body, headers: { "Content-Type": contentType } });

test("the token is read from the posted form", async () => {
  assert.equal(await readPostedToken(post(`token=${token}`)), token);
  assert.equal(await readPostedToken(post("token=a%2Bb%3D%3D", `${form}; charset=UTF-8`)), "a+b==");
});

test("a body that is not a form with one token gives none", async () => {
  assert.equal(await readPostedToken(post("")), null);
  assert.equal(await readPostedToken(post("other=1")), null);
  assert.equal(await readPostedToken(post(`token=${token}&token=${token}`)), null);
  assert.equal(await readPostedToken(post(JSON.stringify({ token }), "application/json")), null);
  assert.equal(await readPostedToken(new Request(address, { method: "POST" })), null);
});

test("a form over the limit is refused, also without its length", async () => {
  const large = `token=${token}&padding=${"a".repeat(16 * 1024)}`;
  assert.equal(await readPostedToken(post(large)), null);
  const chunks = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(large));
      controller.close();
    },
  });
  const chunked = new Request(address, { method: "POST", body: chunks, headers: { "Content-Type": form }, duplex: "half" } as RequestInit);
  assert.equal(await readPostedToken(chunked), null);
});

test("only a frame starts a posted preview", () => {
  const from = (destination?: string) => isFramed(new Request(address, { method: "POST", headers: destination ? { "Sec-Fetch-Dest": destination } : {} }));
  assert.equal(from("iframe"), true);
  assert.equal(from("frame"), true);
  for (const other of ["document", "empty", undefined]) {
    assert.equal(from(other), false, other);
  }
});
