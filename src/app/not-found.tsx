"use client";

import React, { Suspense } from "react";
import DynamicPageClient from "@/app/[slug]/DynamicPageClient";

export default function NotFoundPage() {
  // We use the 404 page as a catch-all for our dynamic CMS pages since 
  // Next.js static exports don't support true SPA dynamic routing.
  // DynamicPageClient will read the URL and fetch the page, or show a 404 UI.
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <DynamicPageClient />
    </Suspense>
  );
}
