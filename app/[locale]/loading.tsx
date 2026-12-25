import { rootLocale } from "@/lib/root-locale";
import { textsOf } from "@/lib/texts";

export default async function Loading() {
  return <p className="text-gray-600">{textsOf(await rootLocale()).loading}</p>;
}
