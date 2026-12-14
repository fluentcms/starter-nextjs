import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const toleranceSeconds = 300;

const maxHeaderLength = 1024;
const maxParts = 8;
const timestampPattern = /^[0-9]{1,12}$/;
const signaturePattern = /^[0-9a-fA-F]{64}$/;

export type Verification = "verified" | "malformed" | "stale" | "mismatch";

interface Signature {
  timestamp: string;
  signatures: Buffer[];
}

// `t=<unix seconds>,v1=<hex>[,v1=<hex>]`: one `t`, one `v1` per signing secret, nothing else.
export function parseSignature(header: string): Signature | null {
  if (header.length > maxHeaderLength) {
    return null;
  }
  const parts = header.split(",");
  if (parts.length > maxParts) {
    return null;
  }

  let timestamp: string | undefined;
  const signatures: Buffer[] = [];
  for (const part of parts) {
    const separator = part.indexOf("=");
    const key = part.slice(0, separator);
    const value = part.slice(separator + 1);
    if (separator < 0) {
      return null;
    } else if (key === "t" && timestamp === undefined && timestampPattern.test(value)) {
      timestamp = value;
    } else if (key === "v1" && signaturePattern.test(value)) {
      signatures.push(Buffer.from(value, "hex"));
    } else {
      return null;
    }
  }

  return timestamp !== undefined && signatures.length > 0 ? { timestamp, signatures } : null;
}

// The HMAC covers the body's bytes as they arrived, so no decoding can change what is checked.
export function verifySignature(header: string | null, body: Uint8Array, secret: string, nowSeconds: number): Verification {
  const parsed = header === null ? null : parseSignature(header);
  if (!parsed || !secret) {
    return "malformed";
  }
  if (Math.abs(nowSeconds - Number(parsed.timestamp)) > toleranceSeconds) {
    return "stale";
  }

  const expected = createHmac("sha256", Buffer.from(secret, "utf8")).update(`${parsed.timestamp}.`).update(body).digest();
  let matched = false;
  // Every `v1` is compared, so the time taken does not tell which one matched.
  for (const signature of parsed.signatures) {
    matched = (signature.length === expected.length && timingSafeEqual(signature, expected)) || matched;
  }
  return matched ? "verified" : "mismatch";
}
