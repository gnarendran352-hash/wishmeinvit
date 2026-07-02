"use client";
/**
 * Admin Editor — Client Component
 * Renders the full EditorPage in adminMode (Upload instead of Share).
 * Includes admin auth guard — redirects to /admin/login if not authenticated.
 *
 * NOTE: We deliberately read the `?id=` query param from window.location.search
 * instead of useSearchParams(). In Next.js static export (output:'export'),
 * useSearchParams() inside a conditionally-rendered client component can cause
 * "This page couldn't load" errors in Chrome (thrown before Suspense can catch).
 * Reading window.location is safe here because this component is always client-side.
 */
import { useEffect, useState, Suspense } from "react";
import { Loader2 } from "lucide-react";
import EditorPage from "@/app/editor/[templateId]/EditorPage";
import { PremiumProvider } from "@/context/PremiumContext";

function EditorShell() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/auth/login", { method: "GET", headers: { "Content-Type": "application/json" } });
        const data = await res.json().catch(() => ({ user: null }));
        if (!cancelled) {
          if (!res.ok || !data?.user) {
            window.location.href = "/admin/login";
            return;
          }
          setAuthed(true);
          setChecking(false);
        }
      } catch {
        if (!cancelled) {
          window.location.href = "/admin/login";
        }
      }
    }
    check();
    return () => { cancelled = true; };
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
      </div>
    );
  }

  if (!authed) return null; // redirecting

  return (
    <PremiumProvider>
      <EditorPage adminMode={true} />
    </PremiumProvider>
  );
}

export default function AdminEditorClient() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
        </div>
      }
    >
      <EditorShell />
    </Suspense>
  );
}
