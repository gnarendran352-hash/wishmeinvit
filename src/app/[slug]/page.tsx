/**
 * Dynamic CMS Page — Server Component wrapper
 * Route: /[slug]
 *
 * generateStaticParams lives here (server component only).
 * DynamicPageClient uses useSearchParams() so it must be wrapped in Suspense.
 */
import React, { Suspense } from "react";
import DynamicPageClient from "./DynamicPageClient";

// Required for static export with output: "export"
export function generateStaticParams() {
  return [{ slug: "placeholder" }];
}

function PageLoader() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-zinc-400">
        <div className="w-8 h-8 border-2 border-pink-300 border-t-pink-500 rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading…</p>
      </div>
    </div>
  );
}

export default function DynamicPageRoute(): React.JSX.Element {
  return (
    <Suspense fallback={<PageLoader />}>
      <DynamicPageClient />
    </Suspense>
  );
}
