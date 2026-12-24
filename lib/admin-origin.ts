// A value that is not exactly an http or https origin counts as unset, so that it never reaches a header or a link malformed.
export function toOrigin(setting: string | undefined): string | null {
  const value = setting?.trim().replace(/\/$/, "");
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.origin === value ? url.origin : null;
  } catch {
    return null;
  }
}

// The origin of the FluentCMS admin, which frames the preview and speaks to it. Read per request, never at build time.
export function adminOrigin(): string | null {
  return toOrigin(process.env.FLUENTCMS_ADMIN_ORIGIN);
}
