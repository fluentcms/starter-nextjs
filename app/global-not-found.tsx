import type { Metadata } from "next";
import { defaultLocale, locales } from "@/lib/locales";
import { articlesPath } from "@/lib/paths";
import { textsOf } from "@/lib/texts";
import "./globals.css";

export const metadata: Metadata = { title: textsOf(defaultLocale).notFound };

// The 404 of an address no route has, and of those the proxy refuses. It is one static page and does not know the address,
// so it speaks every locale.
export default function GlobalNotFound() {
  return (
    <html lang={defaultLocale}>
      <body className="antialiased">
        <main className="mx-auto max-w-2xl space-y-10 px-6 py-12">
          {locales.map((locale) => {
            const Heading = locale === defaultLocale ? "h1" : "h2";
            return (
              <section key={locale} lang={locale}>
                <Heading className="text-3xl font-semibold tracking-tight">{textsOf(locale).notFound}</Heading>
                <p className="mt-4">
                  <a href={articlesPath(locale)} className="text-blue-700 underline">
                    {textsOf(locale).toArticles}
                  </a>
                </p>
              </section>
            );
          })}
        </main>
      </body>
    </html>
  );
}
