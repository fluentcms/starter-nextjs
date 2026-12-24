import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { allTag, entryTag, typeTag } from "@/lib/tags";
import { checkSignatureHeader, matchesSignature } from "@/lib/webhook";

const maxBodyBytes = 1024 * 1024;
const maxCacheTypes = 100;
const typePattern = /^[A-Za-z][A-Za-z0-9_-]{0,99}$/;
const deliveryPattern = /^[A-Za-z0-9-]{1,64}$/;
const idPattern = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
// The host's type tag is `type:<site id or "global">:<type>`; its `entry:<id>` and `site:<id>` tags name no type.
const hostTypeTag = /^type:[^:]{1,64}:([^:]+)$/;
// Its tag of an asset is `media:<id>`, which comes with no type.
const hostMediaTag = /^(media):/;
// The events that change what the Delivery API answers. The host's other content and media events are ignored.
const contentEvents = ["content.published", "content.unpublished", "content.trashed", "content.restored", "content.purged"];
const mediaEvents = ["media.updated", "media.replaced", "media.deleted"];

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

function expire(tags: string[]) {
  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 });
  }
  return answer(200, { revalidated: tags });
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

  if (contentEvents.includes(event)) {
    const { type, documentId } = data;
    if (typeof type !== "string" || !typePattern.test(type) || typeof documentId !== "string" || !idPattern.test(documentId)) {
      return answer(400, { error: "Content event without a valid type and documentId." });
    }
    return expire([typeTag(type), entryTag(type, documentId)]);
  }

  if (mediaEvents.includes(event)) {
    return expire([typeTag("media")]);
  }

  if (event === "cache.invalidated") {
    const tags = Array.isArray(data.tags) ? data.tags : null;
    const named = Array.isArray(data.types) ? data.types : null;
    if (!tags && !named) {
      return answer(400, { error: "cache.invalidated without tags or types." });
    }
    // Since 1.1.0 data.types names every type for a `site:` tag, which names none; a 1.0.0 host sends tags only.
    const candidates = [
      ...(tags ?? []).map((tag) => (typeof tag === "string" ? (hostTypeTag.exec(tag) ?? hostMediaTag.exec(tag))?.[1] : undefined)),
      ...(named ?? []),
    ];
    const types = new Set<string>();
    for (const type of candidates) {
      if (typeof type === "string" && typePattern.test(type)) {
        types.add(typeTag(type));
        if (types.size > maxCacheTypes) {
          // Past the limit the one tag of every cached read revalidates them all, so that no type is left stale.
          return expire([allTag]);
        }
      }
    }
    return expire([...types]);
  }

  return answer(200, { ignored: event.slice(0, 64) });
}
