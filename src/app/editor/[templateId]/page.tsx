import { TEMPLATES } from "@/lib/templates";
import EditorPage from "./EditorPage";

export function generateStaticParams() {
  return TEMPLATES.map((template) => ({ templateId: template.id }));
}

import { Suspense } from "react";
import { PremiumProvider } from "@/context/PremiumContext";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FDFBF7]" />}>
      <PremiumProvider>
        <EditorPage />
      </PremiumProvider>
    </Suspense>
  );
}
