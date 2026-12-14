"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const protocol = "fluentcms-preview";
const version = 2;

type Entry = { type: string; id: string; locale: string };

// The page's side of the admin's `fluentcms-preview` protocol, version 2. Rendered only in Draft Mode; no message carries the token.
export function PreviewBridge({ adminOrigin, entry }: { adminOrigin: string; entry: Entry }) {
  const router = useRouter();
  const { type, id, locale } = entry;

  useEffect(() => {
    if (window.parent === window) {
      return;
    }
    const admin = window.parent;
    const post = (message: Record<string, unknown>) => admin.postMessage({ protocol, version, ...message }, adminOrigin);
    const ready = () => post({ type: "ready", url: window.location.href, entry: { type, id, locale } });

    const receive = (event: MessageEvent) => {
      const data: unknown = event.data;
      if (event.origin !== adminOrigin || event.source !== admin || typeof data !== "object" || data === null) {
        return;
      }
      const message = data as { protocol?: unknown; version?: unknown; type?: unknown };
      if (message.protocol !== protocol || !Number.isInteger(message.version) || (message.version as number) < 1 || (message.version as number) > version) {
        return;
      }
      if (message.type === "hello") {
        ready();
      } else if (message.type === "refresh") {
        router.refresh();
      }
    };

    window.addEventListener("message", receive);
    ready();
    return () => {
      window.removeEventListener("message", receive);
      // The page left by a client navigation (or was hidden by it): the admin forgets `ready` until the next page says it.
      post({ type: "navigated", url: window.location.href });
    };
  }, [adminOrigin, type, id, locale, router]);

  return null;
}
