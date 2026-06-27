/**
 * Admin Edit Page — Server Component wrapper
 * Route: /admin/pages/[pageId]/edit
 *
 * With output: "export", Next.js requires generateStaticParams.
 * We return a placeholder — the actual page loads data from Firestore on the client.
 */
import React from "react";
import EditPageClient from "./EditPageClient";

// Placeholder static params — real page IDs are loaded client-side from Firestore
export function generateStaticParams() {
  return [{ pageId: "placeholder" }];
}

export default function EditCmsPageRoute(): React.JSX.Element {
  return React.createElement(EditPageClient);
}
