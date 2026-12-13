import type { Metadata } from "next";
import { buildPlaceholder, defaultLocale, isLocale } from "@/lib/locales";
import "../globals.css";

export const metadata: Metadata = {
  title: "FluentCMS Next.js starter",
  description: "Next.js frontend starter for FluentCMS",
};

export function generateStaticParams() {
  return [{ locale: buildPlaceholder }];
}

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <html lang={isLocale(locale) ? locale : defaultLocale}>
      <body className="antialiased">
        <main className="mx-auto max-w-2xl px-6 py-12">{children}</main>
      </body>
    </html>
  );
}
