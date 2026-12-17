"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-[#fffaf8] px-5 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#B76E79]">
        Something went wrong
      </p>
      <h1 className="mt-3 font-heading text-3xl font-bold text-[#722F37] sm:text-4xl">
        We couldn&apos;t load this page
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-500">
        An unexpected error occurred. Please try again, or return to the home
        page to keep exploring invitation templates.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-zinc-400">Error ID: {error.digest}</p>
      )}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => unstable_retry()}
          className="rounded-full bg-gradient-to-r from-[#722F37] to-[#B76E79] px-6 py-3 text-sm font-bold text-white transition-all hover:brightness-110"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-[#722F37]/20 bg-white px-6 py-3 text-sm font-bold text-[#722F37] transition-colors hover:bg-[#722F37]/5"
        >
          Go to home
        </Link>
      </div>
    </main>
  );
}
