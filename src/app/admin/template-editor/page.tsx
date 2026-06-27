/**
 * Admin Template Editor — Server Component wrapper
 * Route: /admin/template-editor/[templateId]
 *
 * The actual editor is rendered by AdminEditorClient which is a Client Component.
 */
import AdminEditorClient from "./AdminEditorClient";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";

export default function AdminTemplateEditorPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
      </div>
    }>
      <AdminEditorClient />
    </Suspense>
  );
}
