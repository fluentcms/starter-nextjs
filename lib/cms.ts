import "server-only";
import { createClient } from "@/cms/fluentcms";

function requireEnv(name: "FLUENTCMS_URL" | "FLUENTCMS_KEY"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example.`);
  }
  return value;
}

// A function, so that importing this module reads no environment and `next build` needs none.
export function getCms() {
  return createClient({
    baseUrl: requireEnv("FLUENTCMS_URL"),
    headers: { Authorization: `ApiKey ${requireEnv("FLUENTCMS_KEY")}` },
  });
}
