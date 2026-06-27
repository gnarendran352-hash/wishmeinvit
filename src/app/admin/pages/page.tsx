"use client";
import React, { useEffect, useState, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "../AdminDashboard";
import {
  getAllCmsPages,
  softDeleteCmsPage,
  restoreCmsPage,
  permanentlyDeleteCmsPage,
  publishCmsPage,
  unpublishCmsPage,
} from "@/lib/firestore";
import type { CmsPage } from "@/lib/types";
import {
  Plus,
  Search,
  Trash2,
  Eye,
  Edit2,
  Globe,
  EyeOff,
  RefreshCw,
  Loader2,
  FileText,
  MoreVertical,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Archive,
  RotateCcw,
} from "lucide-react";

type TabKey = "all" | "published" | "draft" | "archived" | "deleted";

const TYPE_STYLES: Record<string, string> = {
  static: "bg-blue-100 text-blue-700",
  landing: "bg-purple-100 text-purple-700",
  legal: "bg-amber-100 text-amber-700",
  custom: "bg-pink-100 text-pink-700",
};

const STATUS_STYLES: Record<string, string> = {
  published: "bg-green-100 text-green-700",
  draft: "bg-amber-100 text-amber-700",
  archived: "bg-zinc-100 text-zinc-500",
  deleted: "bg-red-100 text-red-600",
};

function formatDate(val: unknown): string {
  if (!val) return "-";
  if (
    typeof val === "object" &&
    val !== null &&
    typeof (val as { toDate?: () => Date }).toDate === "function"
  ) {
    return (val as { toDate: () => Date }).toDate().toLocaleDateString();
  }
  if (val instanceof Date) return val.toLocaleDateString();
  return "-";
}

export default function AdminPagesPage() {
  const router = useRouter();
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    permanent: boolean;
  } | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllCmsPages();
      setPages(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push("/admin/login");
      } else {
        loadPages();
      }
    });
    return () => unsub();
  }, [router, loadPages]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = () => setOpenMenuId(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  // â”€â”€ Filtering â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const tabFilter = (p: CmsPage): boolean => {
    if (activeTab === "all") return p.status !== "deleted";
    return p.status === activeTab;
  };

  const searchFilter = (p: CmsPage): boolean => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (p.title ?? "").toLowerCase().includes(q) ||
      (p.slug ?? "").toLowerCase().includes(q)
    );
  };

  const filteredPages = pages.filter(tabFilter).filter(searchFilter);

  const countFor = (tab: TabKey) =>
    tab === "all"
      ? pages.filter((p) => p.status !== "deleted").length
      : pages.filter((p) => p.status === tab).length;

  // â”€â”€ Actions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async function withLoading(id: string, fn: () => Promise<void>) {
    setActionLoading(id);
    try {
      await fn();
      await loadPages();
    } finally {
      setActionLoading(null);
    }
  }

  const handlePublish = (id: string) =>
    withLoading(id, () => publishCmsPage(id));
  const handleUnpublish = (id: string) =>
    withLoading(id, () => unpublishCmsPage(id));
  const handleRestore = (id: string) =>
    withLoading(id, () => restoreCmsPage(id));
  const handleMoveToTrash = (id: string) =>
    withLoading(id, () => softDeleteCmsPage(id));

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const { id, permanent } = confirmDelete;
    setConfirmDelete(null);
    await withLoading(id, () =>
      permanent ? permanentlyDeleteCmsPage(id) : softDeleteCmsPage(id)
    );
  };

  // â”€â”€ Tab definitions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const TABS: { key: TabKey; label: string }[] = [
    { key: "all", label: "All" },
    { key: "published", label: "Published" },
    { key: "draft", label: "Drafts" },
    { key: "archived", label: "Archived" },
    { key: "deleted", label: "Trash" },
  ];

  // â”€â”€ Render helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const TypeBadge = ({ type }: { type?: string }) => (
    <span
      className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
        TYPE_STYLES[type ?? ""] ?? "bg-zinc-100 text-zinc-500"
      }`}
    >
      {type ?? "â€”"}
    </span>
  );

  const StatusBadge = ({ status }: { status?: string }) => (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
        STATUS_STYLES[status ?? ""] ?? "bg-zinc-100 text-zinc-400"
      }`}
    >
      {status === "published" && <CheckCircle2 size={11} />}
      {status === "draft" && <Edit2 size={11} />}
      {status === "archived" && <Archive size={11} />}
      {status === "deleted" && <Trash2 size={11} />}
      {status ?? "â€”"}
    </span>
  );

  const ActionSpinner = ({ id }: { id: string }) =>
    actionLoading === id ? (
      <Loader2 size={14} className="animate-spin text-[#722F37]" />
    ) : null;

  // Per-row inline action buttons
  const RowActions = ({ page }: { page: CmsPage }) => {
    const busy = actionLoading === page.id;
    return (
      <div className="flex items-center gap-1 flex-wrap">
        {/* Edit */}
        <Link
          href={`/admin/pages/${page.id}/edit`}
          className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-[#722F37] transition"
          title="Edit"
        >
          <Edit2 size={15} />
        </Link>
        {/* Preview */}
        <Link
          href={`/${page.slug}`}
          target="_blank"
          className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-blue-600 transition"
          title="Preview"
        >
          <ExternalLink size={15} />
        </Link>

        {/* Publish / Unpublish */}
        {page.status === "draft" || page.status === "archived" ? (
          <button
            onClick={() => handlePublish(page.id!)}
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-green-50 text-zinc-500 hover:text-green-600 transition disabled:opacity-40"
            title="Publish"
          >
            {busy ? <ActionSpinner id={page.id!} /> : <Globe size={15} />}
          </button>
        ) : page.status === "published" ? (
          <button
            onClick={() => handleUnpublish(page.id!)}
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-amber-50 text-zinc-500 hover:text-amber-600 transition disabled:opacity-40"
            title="Unpublish"
          >
            {busy ? <ActionSpinner id={page.id!} /> : <EyeOff size={15} />}
          </button>
        ) : null}

        {/* Restore (deleted) */}
        {page.status === "deleted" && (
          <button
            onClick={() => handleRestore(page.id!)}
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-blue-50 text-zinc-500 hover:text-blue-600 transition disabled:opacity-40"
            title="Restore"
          >
            {busy ? <ActionSpinner id={page.id!} /> : <RotateCcw size={15} />}
          </button>
        )}

        {/* Move to Trash / Delete Forever */}
        {page.status !== "deleted" ? (
          <button
            onClick={() =>
              setConfirmDelete({ id: page.id!, permanent: false })
            }
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-red-50 text-zinc-500 hover:text-red-600 transition disabled:opacity-40"
            title="Move to Trash"
          >
            <Trash2 size={15} />
          </button>
        ) : (
          <button
            onClick={() =>
              setConfirmDelete({ id: page.id!, permanent: true })
            }
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-red-100 text-red-400 hover:text-red-700 transition disabled:opacity-40"
            title="Delete Forever"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    );
  };

  // â”€â”€ JSX â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/pages" />

      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        {/* â”€â”€ Header â”€â”€ */}
        <div className="px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 bg-white/60 backdrop-blur-sm sticky top-0 lg:top-0 z-10">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
              Pages
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              Manage your website pages
            </p>
          </div>
          <Link
            href="/admin/pages/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-md transition hover:shadow-lg hover:brightness-110 active:scale-95"
            style={{
              background: "linear-gradient(135deg, #722F37 0%, #9B3D47 100%)",
            }}
          >
            <Plus size={16} />
            Create Page
          </Link>
        </div>

        <div className="px-6 py-6 space-y-5">
          {/* â”€â”€ Tabs â”€â”€ */}
          <div className="flex gap-0 border-b border-zinc-200 overflow-x-auto">
            {TABS.map(({ key, label }) => {
              const count = countFor(key);
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? "border-[#722F37] text-[#722F37]"
                      : "border-transparent text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  {label}
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold ${
                      active
                        ? "bg-[#722F37]/10 text-[#722F37]"
                        : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* â”€â”€ Search â”€â”€ */}
          <div className="relative max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              placeholder="Search by title or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 focus:border-[#722F37] transition shadow-sm"
            />
          </div>

          {/* â”€â”€ Loading â”€â”€ */}
          {loading && (
            <div className="flex items-center justify-center py-20 text-zinc-400 gap-2">
              <Loader2 size={22} className="animate-spin" />
              <span className="text-sm">Loading pages...</span>
            </div>
          )}

          {/* â”€â”€ Empty state â”€â”€ */}
          {!loading && filteredPages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
                <FileText size={28} className="text-zinc-300" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-700 mb-1">
                No pages yet
              </h3>
              <p className="text-sm text-zinc-400 mb-5">
                {search
                  ? "No pages match your search."
                  : "Create your first page to get started."}
              </p>
              {!search && (
                <Link
                  href="/admin/pages/create"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white shadow transition hover:brightness-110"
                  style={{
                    background:
                      "linear-gradient(135deg, #722F37 0%, #9B3D47 100%)",
                  }}
                >
                  <Plus size={15} />
                  Create your first page
                </Link>
              )}
            </div>
          )}

          {/* â”€â”€ Desktop Table â”€â”€ */}
          {!loading && filteredPages.length > 0 && (
            <>
              <div className="hidden md:block rounded-2xl overflow-hidden shadow-sm border border-zinc-200 bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200">
                      <th className="text-left px-5 py-3 font-semibold text-zinc-500 text-xs uppercase tracking-wide">
                        Title & Slug
                      </th>
                      <th className="text-left px-4 py-3 font-semibold text-zinc-500 text-xs uppercase tracking-wide">
                        Type
                      </th>
                      <th className="text-left px-4 py-3 font-semibold text-zinc-500 text-xs uppercase tracking-wide">
                        Status
                      </th>
                      <th className="text-left px-4 py-3 font-semibold text-zinc-500 text-xs uppercase tracking-wide">
                        Views
                      </th>
                      <th className="text-left px-4 py-3 font-semibold text-zinc-500 text-xs uppercase tracking-wide">
                        Updated
                      </th>
                      <th className="text-right px-5 py-3 font-semibold text-zinc-500 text-xs uppercase tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredPages.map((page) => (
                      <tr
                        key={page.id}
                        className="group hover:bg-zinc-50/70 transition"
                      >
                        {/* Title & Slug */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-zinc-800 leading-snug">
                            {page.title || "Untitled"}
                          </p>
                          <code className="text-xs text-zinc-400 font-mono">
                            /{page.slug}
                          </code>
                        </td>
                        {/* Type */}
                        <td className="px-4 py-4">
                          <TypeBadge type={page.type} />
                        </td>
                        {/* Status */}
                        <td className="px-4 py-4">
                          <StatusBadge status={page.status} />
                        </td>
                        {/* Views */}
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center gap-1 text-zinc-500">
                            <Eye size={13} />
                            {page.viewCount ?? 0}
                          </span>
                        </td>
                        {/* Updated */}
                        <td className="px-4 py-4 text-zinc-400 whitespace-nowrap">
                          {formatDate(page.updatedAt)}
                        </td>
                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex justify-end">
                            <RowActions page={page} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* â”€â”€ Mobile Cards â”€â”€ */}
              <div className="md:hidden space-y-3">
                {filteredPages.map((page) => (
                  <div
                    key={page.id}
                    className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-zinc-800 leading-snug">
                          {page.title || "Untitled"}
                        </p>
                        <code className="text-xs text-zinc-400 font-mono">
                          /{page.slug}
                        </code>
                      </div>
                      <StatusBadge status={page.status} />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <TypeBadge type={page.type} />
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                        <Eye size={12} />
                        {page.viewCount ?? 0}
                      </span>
                      <span className="text-xs text-zinc-300">
                        {formatDate(page.updatedAt)}
                      </span>
                    </div>
                    <div className="border-t border-zinc-100 pt-3">
                      <RowActions page={page} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>

      {/* â”€â”€ Confirm Delete Modal â”€â”€ */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Icon */}
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 mx-auto mb-4">
              {confirmDelete.permanent ? (
                <Trash2 size={22} className="text-red-600" />
              ) : (
                <Archive size={22} className="text-amber-500" />
              )}
            </div>

            <h2 className="text-center text-lg font-bold text-zinc-800 mb-2">
              {confirmDelete.permanent ? "Delete Forever?" : "Move to Trash?"}
            </h2>
            <p className="text-center text-sm text-zinc-500 mb-6">
              {confirmDelete.permanent
                ? "This action is permanent and cannot be undone. The page will be removed from Firestore entirely."
                : "The page will be moved to the Trash. You can restore it later."}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-zinc-200 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition ${
                  confirmDelete.permanent
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-amber-500 hover:bg-amber-600"
                }`}
              >
                {confirmDelete.permanent ? "Delete Forever" : "Move to Trash"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

