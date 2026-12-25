import type { Locale } from "@/lib/locales";
import { textsOf } from "@/lib/texts";

export function exitHref(locale: Locale, slug?: string): string {
  const query = new URLSearchParams({ locale });
  if (slug) {
    query.set("slug", slug);
  }
  return `/api/preview/exit?${query}`;
}

// A plain <a>: a prefetched <Link> would end the preview before it is clicked.
export function PreviewBanner({ href, locale, children }: { href: string; locale: Locale; children?: React.ReactNode }) {
  const texts = textsOf(locale);
  return (
    <aside role="status" className="mb-8 flex items-center justify-between gap-4 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <span>{children ?? texts.draftNotice}</span>
      <a href={href} className="shrink-0 font-medium underline">
        {texts.exitPreview}
      </a>
    </aside>
  );
}
