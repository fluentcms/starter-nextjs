import { locale } from "next/root-params";
import { defaultLocale, isLocale, type Locale } from "./locales";

// The locale of the address, for the files that get no params, such as not-found.tsx.
export async function rootLocale(): Promise<Locale> {
  const value = await locale();
  return value !== undefined && isLocale(value) ? value : defaultLocale;
}
