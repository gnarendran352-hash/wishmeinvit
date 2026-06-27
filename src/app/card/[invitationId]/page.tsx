/* ==========================================
   /card/[invitationId] — Static page
   OG metadata is set dynamically in PublicCardPage
   via document.title (Firebase static export mode)
   ========================================== */

import PublicCardPage from "./PublicCardPage";

export function generateStaticParams() {
  return [{ invitationId: "demo" }];
}

export default function Page() {
  return <PublicCardPage />;
}
