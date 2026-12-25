// The locales of your FluentCMS site. A delivery key cannot read them from the host, so they are listed here.
export const locales = ["en", "fr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// The name of a locale in its own language, as a reader who looks for it knows it.
export function localeName(locale: Locale): string {
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

// Cache Components needs one value per dynamic segment at build time. No page reads the host for this one.
export const buildPlaceholder = "__build__";
