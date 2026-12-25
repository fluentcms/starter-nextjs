import Link from "next/link";
import { localeName, locales, type Locale } from "@/lib/locales";
import { articlePath, articlesPath } from "@/lib/paths";
import type { Addresses } from "@/lib/seo";
import { textsOf } from "@/lib/texts";

// `addresses` holds the address of the shown article per locale; a locale without one links to its list.
export function LocaleSwitch({ current, addresses = {} }: { current: Locale; addresses?: Addresses }) {
  return (
    <nav aria-label={textsOf(current).language} className="mb-8 flex justify-end gap-3 text-sm">
      {locales.map((locale) => {
        if (locale === current) {
          return (
            <span key={locale} aria-current="true" className="font-semibold">
              {localeName(locale)}
            </span>
          );
        }
        const slug = addresses[locale]?.slug;
        return (
          <Link
            key={locale}
            href={slug ? articlePath(locale, slug) : articlesPath(locale)}
            hrefLang={locale}
            lang={locale}
            className="text-blue-700 underline"
          >
            {localeName(locale)}
          </Link>
        );
      })}
    </nav>
  );
}
