import Link from "next/link";
import { articlesPath } from "@/lib/paths";
import { rootLocale } from "@/lib/root-locale";
import { textsOf } from "@/lib/texts";

export default async function NotFound() {
  const locale = await rootLocale();
  const texts = textsOf(locale);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{texts.notFound}</h1>
      <p className="mt-4">
        <Link href={articlesPath(locale)} className="text-blue-700 underline">
          {texts.toArticles}
        </Link>
      </p>
    </>
  );
}
