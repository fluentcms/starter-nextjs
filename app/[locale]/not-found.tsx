import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-4">
        <Link href="/" className="text-blue-700 underline">
          Go to the articles
        </Link>
      </p>
    </>
  );
}
