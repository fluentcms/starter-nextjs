"use client";

import { useParams } from "next/navigation";
import { defaultLocale, isLocale } from "@/lib/locales";
import { textsOf } from "@/lib/texts";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const { locale } = useParams<{ locale: string }>();
  const texts = textsOf(isLocale(locale) ? locale : defaultLocale);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{texts.errorTitle}</h1>
      <p className="mt-4">{texts.errorText}</p>
      <button type="button" onClick={() => retry()} className="mt-4 rounded border border-gray-300 px-4 py-2">
        {texts.retry}
      </button>
    </>
  );
}
