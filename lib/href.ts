// http, https, mailto and tel, or no scheme. Browsers drop some control characters, so any is refused, and read "\" as "/",
// so two of either at the start name another host.
export function safeHref(value: unknown): string | null {
  const href = typeof value === "string" ? value.trim() : "";
  if (!href || /[\u0000-\u001f\u007f]/.test(href) || /^[/\\]{2}/.test(href)) {
    return null;
  }
  const scheme = /^([^/?#:]*):/.exec(href)?.[1];
  return scheme === undefined || /^(https?|mailto|tel)$/i.test(scheme) ? href : null;
}
