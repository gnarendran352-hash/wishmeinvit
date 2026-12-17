"use client";
import { useState } from "react";
import SupabaseTemplatesAdmin from "./SupabaseTemplatesAdmin";
import TemplatesAdmin from "./TemplatesAdmin";

/**
 * /admin/templates
 *
 * Each component (TemplatesAdmin / SupabaseTemplatesAdmin) owns its own
 * full-screen layout including the AdminSidebar. The tab bar is embedded
 * inside each component's top content area via the shared TAB_BAR prop.
 *
 * We pass the current tab state down so the tab bar can stay consistent
 * without duplicating UI or causing nested-sidebar issues.
 */
export default function Page() {
  const [tab, setTab] = useState<"supabase" | "firebase">("supabase");

  // Shared tab bar rendered inside each component's header
  const tabBar = (
    <div className="border-b border-zinc-200 bg-white px-6 flex items-center gap-1 pt-3 flex-shrink-0">
      <button
        onClick={() => setTab("supabase")}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-bold border-b-2 transition-all -mb-px ${
          tab === "supabase"
            ? "border-[#722F37] text-[#722F37] bg-[#FFF0F3]"
            : "border-transparent text-zinc-400 hover:text-zinc-600"
        }`}
      >
        ☁️ ZIP Templates (Supabase)
      </button>
      <button
        onClick={() => setTab("firebase")}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-bold border-b-2 transition-all -mb-px ${
          tab === "firebase"
            ? "border-[#722F37] text-[#722F37] bg-[#FFF0F3]"
            : "border-transparent text-zinc-400 hover:text-zinc-600"
        }`}
      >
        🔥 Built-in Templates (Firebase)
      </button>
    </div>
  );

  if (tab === "supabase") return <SupabaseTemplatesAdmin tabBar={tabBar} />;
  return <TemplatesAdmin tabBar={tabBar} />;
}
