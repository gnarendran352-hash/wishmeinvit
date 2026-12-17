"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { AdminSidebar } from "../../../AdminDashboard";
import PageBuilder from "@/components/cms/PageBuilder";
import {
  getCmsPageById,
  updateCmsPage,
  publishCmsPage,
  unpublishCmsPage,
} from "@/lib/firestore";
import type { PageBlock, PageType, PageStatus } from "@/lib/types";
import { auth } from "@/lib/firebase";

/* ─── Slug helper ─────────────────────────────────────────────────────────── */

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ══════════════════════════════════════════════════════════════════════════════
   Edit CMS Page
══════════════════════════════════════════════════════════════════════════════ */

export default function EditPageAdmin() {
  const params = useParams();
  const pageId = typeof params.pageId === "string" ? params.pageId : "";
  const router = useRouter();

  /* ─── Form state ─────────────────────────────────────────────────────────── */
  const [title, setTitle]             = useState("");
  const [slug, setSlug]               = useState("");
  const [type, setType]               = useState<PageType>("static");
  const [status, setStatus]           = useState<PageStatus>("draft");
  const [blocks, setBlocks]           = useState<PageBlock[]>([]);
  const [seoTitle, setSeoTitle]       = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [ogImage, setOgImage]         = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [robots, setRobots]           = useState("index, follow");
  const [saving, setSaving]           = useState(false);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState(false);
  const [savedSlug, setSavedSlug]     = useState("");

  /* ─── Load page on mount ─────────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const page = await getCmsPageById(pageId);
        if (cancelled) return;
        if (!page) { setError("Page not found."); setLoading(false); return; }
        setTitle(page.title);
        setSlug(page.slug);
        setSavedSlug(page.slug);
        setType(page.type);
        setStatus(page.status);
        setBlocks(page.blocks ?? []);
        setSeoTitle(page.seoTitle ?? "");
        setSeoDescription(page.seoDescription ?? "");
        setSeoKeywords(page.seoKeywords ?? "");
        setOgImage(page.ogImage ?? "");
        setCanonicalUrl(page.canonicalUrl ?? "");
        setRobots(page.robots ?? "index, follow");
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load page.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [pageId]);

  /* ─── Handlers ───────────────────────────────────────────────────────────── */

  const handleSave = async (publish: boolean) => {
    if (!title.trim()) { setError("Page title is required."); return; }
    if (!slug.trim())  { setError("Slug is required."); return; }

    const user = auth.currentUser;
    if (!user) {
      router.push("/admin/login");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const finalStatus: PageStatus = publish ? "published" : "draft";
      await updateCmsPage(pageId, {
        title: title.trim(),
        slug: slug.trim(),
        type,
        status: finalStatus,
        blocks,
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
        seoKeywords: seoKeywords.trim(),
        ogImage: ogImage.trim(),
        canonicalUrl: canonicalUrl.trim(),
        robots,
      });
      if (publish && status !== "published") {
        await publishCmsPage(pageId);
      }
      setSavedSlug(slug.trim());
      setStatus(finalStatus);
    } catch (err) {
      let msg = err instanceof Error ? err.message : "Failed to update page.";
      if (msg.includes("Missing or insufficient permissions")) {
        msg = "You do not have permission to edit pages. Please contact an administrator.";
      }
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleUnpublish = async () => {
    setSaving(true);
    try {
      await unpublishCmsPage(pageId);
      setStatus("draft");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unpublish.");
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = () => {
    window.open(`/${savedSlug}?preview=true`, "_blank");
  };

  /* ─── Shared styles ──────────────────────────────────────────────────────── */
  const inp   = "w-full bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#722F37] focus:ring-1 focus:ring-[#722F37]/30 transition";
  const lbl   = "block text-xs font-semibold text-zinc-500 mb-1 uppercase tracking-wider";
  const field = "space-y-1";

  /* ─── Loading / not-found states ─────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex">
        <AdminSidebar active="/admin/pages" />
        <main className="flex-1 flex items-center justify-center pt-14 lg:pt-0">
          <div className="flex flex-col items-center gap-3 text-zinc-500">
            <div className="w-8 h-8 border-2 border-[#722F37]/40 border-t-[#722F37] rounded-full animate-spin" />
            <p className="text-sm">Loading page…</p>
          </div>
        </main>
      </div>
    );
  }

  /* ─── Render ─────────────────────────────────────────────────────────────── */

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/pages" />

      <main className="flex-1 overflow-auto pt-14 lg:pt-0 flex flex-col">

        {/* ── Top bar ──────────────────────────────────────────────────────── */}
        <div className="sticky top-0 z-30 bg-white border-b border-zinc-200 shadow-sm px-6 py-3 flex items-center gap-4">
          <Link
            href="/admin/pages"
            className="flex items-center gap-1.5 text-zinc-500 hover:text-[#722F37] text-sm font-medium transition"
          >
            ← Back
          </Link>
          <div className="flex-1">
            <h1 className="text-lg font-extrabold text-zinc-900">Edit Page</h1>
            {/* Slug pill */}
            <div className="flex items-center gap-2 mt-0.5">
              {editingSlug ? (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-zinc-400">/</span>
                  <input
                    autoFocus
                    className="text-xs border border-[#722F37]/40 rounded px-1.5 py-0.5 text-zinc-700 focus:outline-none focus:ring-1 focus:ring-[#722F37]/30"
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    onBlur={() => setEditingSlug(false)}
                    onKeyDown={(e) => e.key === "Enter" && setEditingSlug(false)}
                  />
                </div>
              ) : (
                <button
                  onClick={() => setEditingSlug(true)}
                  className="text-xs font-mono bg-zinc-100 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-700 rounded px-2 py-0.5 transition"
                  title="Click to edit slug"
                >
                  /{slug}
                </button>
              )}
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase ${
                  status === "published"
                    ? "bg-emerald-100 text-emerald-700"
                    : status === "archived"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-zinc-100 text-zinc-500"
                }`}
              >
                {status}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 font-medium">
              {error}
            </p>
          )}

          {/* Preview */}
          <button
            onClick={handlePreview}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-600 text-sm font-medium transition"
          >
            👁 Preview
          </button>

          {/* Unpublish (only if published) */}
          {status === "published" && (
            <button
              onClick={handleUnpublish}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-700 text-sm font-medium transition disabled:opacity-50"
            >
              Unpublish
            </button>
          )}

          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 text-sm font-semibold transition disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Draft"}
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#722F37] hover:bg-[#8b3a44] text-white text-sm font-bold transition disabled:opacity-50 shadow-md hover:shadow-[#722F37]/30"
          >
            {saving ? "Saving…" : status === "published" ? "Save" : "Save & Publish"}
          </button>
        </div>

        {/* ── Body: builder + settings ──────────────────────────────────────── */}
        <div className="flex flex-1 min-h-0 gap-0">

          {/* Left: Page Builder */}
          <div className="flex-1 p-5 overflow-auto">
            <PageBuilder blocks={blocks} onChange={setBlocks} />
          </div>

          {/* Right: Settings panel */}
          <div className="w-80 flex-shrink-0 bg-white border-l border-zinc-200 overflow-y-auto">
            <SettingsPanel>

              {/* ── Page Settings ─────────────────────────────────────────── */}
              <SettingsSection title="Page Settings" defaultOpen>
                <div className={field}>
                  <label className={lbl}>Page Title</label>
                  <input
                    className={inp}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Privacy Policy"
                  />
                </div>
                <div className={field}>
                  <label className={lbl}>Slug</label>
                  <div className="flex items-center gap-1 bg-white border border-zinc-200 rounded-lg px-3 py-2 text-sm focus-within:border-[#722F37] focus-within:ring-1 focus-within:ring-[#722F37]/30 transition">
                    <span className="text-zinc-400 select-none">/</span>
                    <input
                      className="flex-1 text-zinc-800 placeholder-zinc-400 focus:outline-none bg-transparent"
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(slugify(e.target.value))}
                      placeholder="page-slug"
                    />
                  </div>
                </div>
                <div className={field}>
                  <label className={lbl}>Page Type</label>
                  <select className={inp} value={type} onChange={(e) => setType(e.target.value as PageType)}>
                    <option value="static">Static</option>
                    <option value="landing">Landing</option>
                    <option value="legal">Legal</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div className={field}>
                  <label className={lbl}>Status</label>
                  <select className={inp} value={status} onChange={(e) => setStatus(e.target.value as PageStatus)}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </SettingsSection>

              {/* ── SEO ────────────────────────────────────────────────────── */}
              <SettingsSection title="SEO">
                <div className={field}>
                  <label className={lbl}>SEO Title</label>
                  <input className={inp} type="text" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Overrides page title in search" />
                </div>
                <div className={field}>
                  <label className={lbl}>Meta Description</label>
                  <textarea className={`${inp} min-h-[80px] resize-y`} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="160-char summary for Google..." />
                </div>
                <div className={field}>
                  <label className={lbl}>Keywords</label>
                  <textarea className={`${inp} min-h-[60px] resize-y`} value={seoKeywords} onChange={(e) => setSeoKeywords(e.target.value)} placeholder="keyword1, keyword2, ..." />
                </div>
                <div className={field}>
                  <label className={lbl}>OG Image URL</label>
                  <input className={inp} type="url" value={ogImage} onChange={(e) => setOgImage(e.target.value)} placeholder="https://..." />
                </div>
                <div className={field}>
                  <label className={lbl}>Canonical URL</label>
                  <input className={inp} type="url" value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} placeholder="https://..." />
                </div>
                <div className={field}>
                  <label className={lbl}>Robots</label>
                  <select className={inp} value={robots} onChange={(e) => setRobots(e.target.value)}>
                    <option value="index, follow">index, follow</option>
                    <option value="noindex, follow">noindex, follow</option>
                    <option value="index, nofollow">index, nofollow</option>
                    <option value="noindex, nofollow">noindex, nofollow</option>
                  </select>
                </div>
              </SettingsSection>

            </SettingsPanel>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ─── Helper components ───────────────────────────────────────────────────── */

function SettingsPanel({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-zinc-100">{children}</div>;
}

function SettingsSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold text-zinc-700 hover:bg-zinc-50 transition"
      >
        {title}
        <span className={`text-zinc-400 text-xs transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && <div className="px-5 pb-5 space-y-3">{children}</div>}
    </div>
  );
}
