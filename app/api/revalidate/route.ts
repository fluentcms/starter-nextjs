import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { effectOf } from "@/lib/deliveries";
import { removedTag } from "@/lib/tags";
import { checkSignatureHeader, matchesSignature } from "@/lib/webhook";

const maxBodyBytes = 1024 * 1024;
const deliveryPattern = /^[A-Za-z0-9-]{1,64}$/;

class TooLarge extends Error {}

function answer(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status });
}

async function readBody(request: NextRequest): Promise<Uint8Array> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBodyBytes) {
    throw new TooLarge();
  }
  const chunks: Uint8Array[] = [];
  let length = 0;
  const reader = request.body?.getReader();
  for (let read = await reader?.read(); read && !read.done; read = await reader?.read()) {
    length += read.value.byteLength;
    if (length > maxBodyBytes) {
      await reader?.cancel();
      throw new TooLarge();
    }
    chunks.push(read.value);
  }
  return Buffer.concat(chunks, length);
}

function parse(body: Uint8Array): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function refuse(delivery: string, reason: string) {
  console.warn("Webhook delivery %s refused: signature %s.", delivery, reason);
  return answer(401, { error: "Invalid signature." });
}

export async function POST(request: NextRequest) {
  // Logged only when shaped like the host's ids, so a forged header cannot write into the log.
  const deliveryHeader = request.headers.get("x-fluentcms-delivery");
  const delivery = deliveryHeader === null ? "none" : deliveryPattern.test(deliveryHeader) ? deliveryHeader : "invalid";
  const secret = process.env.FLUENTCMS_WEBHOOK_SECRET;
  if (!secret) {
    console.error("Webhook delivery %s refused: FLUENTCMS_WEBHOOK_SECRET is not set.", delivery);
    return answer(500, { error: "Webhook not configured." });
  }

  const header = checkSignatureHeader(request.headers.get("x-fluentcms-signature"), Math.floor(Date.now() / 1000));
  if ("refused" in header) {
    return refuse(delivery, header.refused);
  }

  let body: Uint8Array;
  try {
    body = await readBody(request);
  } catch (error) {
    if (error instanceof TooLarge) {
      return answer(413, { error: "Body too large." });
    }
    // A client that went away mid-body; nobody may be left to read the answer.
    console.warn("Webhook delivery %s refused: body could not be read.", delivery);
    return answer(400, { error: "Body could not be read." });
  }

  if (!matchesSignature(header.signature, body, secret)) {
    return refuse(delivery, "mismatch");
  }

  // The signature covers the body and not the X-FluentCMS-Event header, so the event is read from the body.
  const payload = parse(body);
  if (!payload || typeof payload.event !== "string") {
    return answer(400, { error: "Body is not a webhook payload." });
  }
  const event = payload.event;
  const data = record(payload.data);

  if (event === "ping") {
    return answer(200, { ok: true });
  }

  const effect = effectOf(event, data);
  if ("malformed" in effect) {
    return answer(400, { error: effect.malformed });
  }
  if ("ignored" in effect) {
    return answer(200, { ignored: event.slice(0, 64) });
  }
  for (const tag of effect.revalidate) {
    if (effect.removed) {
      revalidateTag(removedTag(tag), { expire: 0 });
    } else {
      // The next request still gets the old copy while a new one is made, for as long as the page would have lived.
      revalidateTag(tag, "hours");
    }
  }
  return answer(200, { revalidated: effect.revalidate });
}
