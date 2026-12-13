import type { Locale } from "@/lib/locales";

export function PublishDate({ value, locale }: { value: string; locale: Locale }) {
  return <time dateTime={value}>{new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(value))}</time>;
}
