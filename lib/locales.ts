// The locales of your FluentCMS site. A delivery key cannot read them from the host, so they are listed here.
export const locales = ["en", "fr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// Cache Components needs one value per dynamic segment at build time. No page reads the host for this one.
export const buildPlaceholder = "__build__";
