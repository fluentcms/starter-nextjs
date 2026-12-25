import "server-only";
import { FluentCmsClient } from "@fluentcms/client";
import { createClient } from "@/cms/fluentcms";
import { retrying } from "./retry";

function requireEnv(name: "FLUENTCMS_URL" | "FLUENTCMS_KEY"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example.`);
  }
  return value;
}

// Functions, so that importing this module reads no environment and `next build` needs none.
export function getClient() {
  return new FluentCmsClient({
    baseUrl: requireEnv("FLUENTCMS_URL"),
    headers: { Authorization: `ApiKey ${requireEnv("FLUENTCMS_KEY")}` },
    fetch: retrying(fetch),
    timeoutMs: 10_000,
  });
}

export function getCms() {
  return createClient(getClient());
}

// A preview token reads its one draft on its own: the host refuses a request that also carries the key.
export function getPreviewCms(token: string) {
  return createClient(
    new FluentCmsClient({
      baseUrl: requireEnv("FLUENTCMS_URL"),
      headers: { Authorization: `Preview ${token}` },
      fetch: retrying(fetch),
      timeoutMs: 10_000,
    }),
  );
}

export function cmsUrl(path: string): string {
  const base = requireEnv("FLUENTCMS_URL").replace(/\/*$/, "/");
  return new URL(path.replace(/^\//, ""), base).toString();
}
