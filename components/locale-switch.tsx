import Link from "next/link";
import { locales, type Locale } from "@/lib/locales";
import { articlePath, articlesPath } from "@/lib/paths";
import type { Addresses } from "@/lib/seo";

// `addresses` holds the address of the shown article per locale; a locale without one links to its list.
export function LocaleSwitch({ current, addresses = {} }: { current: Locale; addresses?: Addresses }) {
  return (
    <nav aria-label="Language" className="mb-8 flex justify-end gap-3 text-sm uppercase">
      {locales.map((locale) => {
        if (locale === current) {
          return (
            <span key={locale} aria-current="true" className="font-semibold">
              {locale}
            </span>
          );
        }
        const slug = addresses[locale]?.slug;
        return (
          <Link key={locale} href={slug ? articlePath(locale, slug) : articlesPath(locale)} hrefLang={locale} className="text-blue-700 underline">
            {locale}
          </Link>
        );
      })}
    </nav>
  );
}
