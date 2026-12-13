"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-4">The content could not be loaded.</p>
      <button type="button" onClick={() => retry()} className="mt-4 rounded border border-gray-300 px-4 py-2">
        Try again
      </button>
    </>
  );
}
