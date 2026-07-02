"use client";
import React, { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "../AdminDashboard";
import {
  getAllPages, deletePage, CmsPage, CmsPageType, CmsPageStatus,
  seedDefaultPages, publishPage, unpublishPage, duplicatePage,
} from "@/lib/api";
import {
  FileText, Plus, Edit, Trash2, Search, Loader2, Sparkles, ShieldAlert,
  Globe, EyeOff, Copy, CheckSquare, Square, RefreshCw, Archive, Send,
  ChevronDown, Filter, BarChart3, Eye, Clock, Calendar, Tag,
  ExternalLink, AlertCircle,
} from "lucide-react";

type FilterStatus = "all" | CmsPageStatus;
type FilterType = "all" | CmsPageType;

type PageTypeLabel = { label: string; color: string };

const PAGE_TYPE_LABELS: Record<string, PageTypeLabel> = {
  system:     { label: "System",     color: "bg-zinc-100 text-zinc-600" },
  custom:     { label: "Custom",     color: "bg-blue-100 text-blue-700" },
  legal:      { label: "Legal",      color: "bg-amber-100 text-amber-700" },
  landing:    { label: "Landing",    color: "bg-purple-100 text-purple-700" },
  marketing:  { label: "Marketing",  color: "bg-pink-100 text-pink-700" },
  blog:       { label: "Blog",       color: "bg-teal-100 text-teal-700" },
  invitation: { label: "Invitation", color: "bg-rose-100 text-rose-700" },
};

const STATUS_LABELS: Record<string, { label: string; color: string; dot: string }> = {
  published: { label: "Published", color: "bg-green-100 text-green-700",  dot: "bg-green-500"  },
  draft:     { label: "Draft",     color: "bg-zinc-100 text-zinc-600",    dot: "bg-zinc-400"   },
  scheduled: { label: "Scheduled", color: "bg-blue-100 text-blue-700",    dot: "bg-blue-500"   },
  archived:  { label: "Archived",  color: "bg-red-100 text-red-600",      dot: "bg-red-500"    },
  private:   { label: "Private",   color: "bg-purple-100 text-purple-700",dot: "bg-purple-500" },
};

export default function AdminPagesList() {
  const [loading, setLoading]         = useState(true);
  const [seeding, setSeeding]         = useState(false);
  const [pages, setPages]             = useState<CmsPage[]>([]);
  const [search, setSearch]           = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [filterType, setFilterType]   = useState<FilterType>("all");
  const [selected, setSelected]       = useState<Set<string>>(new Set());
  const [bulkOp, setBulkOp]           = useState(false);
  const [toast, setToast]             = useState<{ msg: string; ok: boolean } | null>(null);
  const router = useRouter();

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/auth/login", { method: "GET", headers: { "Content-Type": "application/json" } });
        const data = await res.json().catch(() => ({ user: null }));
        if (!cancelled) {
          if (!res.ok || !data?.user) {
            router.push("/admin/login");
            return;
          }
          loadPages();
        }
      } catch {
        if (!cancelled) {
          router.push("/admin/login");
        }
      }
    }
    check();
    return () => { cancelled = true; };
  }, [router]);

  const loadPages = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAllPages();
      // Sort: custom > system, then alphabetically
      data.sort((a: CmsPage, b: CmsPage) => {
        if (a.pageType === "custom" && b.pageType !== "custom") return -1;
        if (b.pageType === "custom" && a.pageType !== "custom") return 1;
        return a.title.localeCompare(b.title);
      });
      setPages(data);
    } catch { showToast("Failed to load pages", false); }
    finally { setLoading(false); }
  }, []);

  const handleSeed = async () => {
    if (!confirm("This will auto-discover and seed all existing website routes. Continue?")) return;
    setSeeding(true);
    try {
      await seedDefaultPages();
      await loadPages();
      showToast("All website routes seeded successfully!");
    } catch { showToast("Seeding failed", false); }
    finally { setSeeding(false); }
  };

  const handleDelete = async (id?: string, isProtected?: boolean) => {
    if (!id) return;
    if (isProtected) { showToast("Protected system pages cannot be deleted.", false); return; }
    if (!confirm("Delete this page permanently?")) return;
    await deletePage(id);
    setPages(prev => prev.filter(p => p.id !== id));
    showToast("Page deleted.");
  };

  const handlePublish = async (id: string) => {
    await publishPage(id);
    setPages(prev => prev.map(p => p.id === id ? { ...p, status: "published" } : p));
    showToast("Page published.");
  };

  const handleUnpublish = async (id: string) => {
    await unpublishPage(id);
    setPages(prev => prev.map(p => p.id === id ? { ...p, status: "draft" } : p));
    showToast("Page set to draft.");
  };

  const handleDuplicate = async (page: CmsPage) => {
    await duplicatePage(page.id);
    await loadPages();
    showToast("Page duplicated.");
  };

  const handleBulkAction = async (action: "publish" | "unpublish" | "delete") => {
    if (selected.size === 0) return;
    setBulkOp(true);
    try {
      for (const id of selected) {
        const page = pages.find(p => p.id === id);
        if (action === "publish") await publishPage(id);
        else if (action === "unpublish") await unpublishPage(id);
        else if (action === "delete" && !page?.isProtected) await deletePage(id);
      }
      await loadPages();
      setSelected(new Set());
      showToast(`Bulk ${action} complete.`);
    } catch { showToast("Bulk action failed", false); }
    finally { setBulkOp(false); }
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === filteredPages.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredPages.map(p => p.id!).filter(Boolean)));
    }
  };

  const filteredPages = useMemo(() => {
    const q = search.toLowerCase();
    return pages.filter(p => {
      const matchSearch = !q ||
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.metaTitle || "").toLowerCase().includes(q) ||
        (p.systemRoute || "").toLowerCase().includes(q);
      const matchStatus = filterStatus === "all" || p.status === filterStatus;
      const matchType   = filterType === "all" || p.pageType === filterType;
      return matchSearch && matchStatus && matchType;
    });
  }, [pages, search, filterStatus, filterType]);

  const stats = useMemo(() => ({
    published: pages.filter(p => p.status === "published").length,
    draft:     pages.filter(p => p.status === "draft").length,
    system:    pages.filter(p => p.pageType === "system").length,
    custom:    pages.filter(p => p.pageType === "custom").length,
    legal:     pages.filter(p => p.pageType === "legal").length,
    invitation:pages.filter(p => p.pageType === "invitation").length,
  }), [pages]);

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      <AdminSidebar active="/admin/pages" />
      <main className="flex-1 overflow-y-auto">
        {/* Toast */}
        {toast && (
          <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg font-semibold text-sm flex items-center gap-2 transition-all ${toast.ok ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
            {toast.ok ? <CheckSquare className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}

        <div className="p-8 max-w-screen-xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-black text-zinc-900 flex items-center gap-3">
                <FileText className="w-8 h-8 text-indigo-600" />
                CMS Pages
              </h1>
              <p className="text-zinc-500 mt-1">Manage every page of your website — SEO, content, visibility and more.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleSeed}
                disabled={seeding}
                className="bg-white border border-zinc-200 hover:border-indigo-300 text-zinc-700 hover:text-indigo-600 px-4 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-sm text-sm disabled:opacity-50"
              >
                {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-indigo-500" />}
                Auto-Discover Routes
              </button>
              <Link
                href="/admin/pages/create"
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-sm text-sm"
              >
                <Plus className="w-4 h-4" />
                New Page
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
            {[
              { label: "Published",   count: stats.published,  color: "text-green-600",  bg: "bg-green-50",  border: "border-green-100",  dot: "bg-green-500"  },
              { label: "Draft",       count: stats.draft,      color: "text-zinc-600",   bg: "bg-zinc-50",   border: "border-zinc-200",   dot: "bg-zinc-400"   },
              { label: "System",      count: stats.system,     color: "text-blue-600",   bg: "bg-blue-50",   border: "border-blue-100",   dot: "bg-blue-500"   },
              { label: "Custom",      count: stats.custom,     color: "text-purple-600", bg: "bg-purple-50", border: "border-purple-100", dot: "bg-purple-500" },
              { label: "Legal",       count: stats.legal,      color: "text-amber-700",  bg: "bg-amber-50",  border: "border-amber-100",  dot: "bg-amber-500"  },
              { label: "Invitations", count: stats.invitation, color: "text-rose-600",   bg: "bg-rose-50",   border: "border-rose-100",   dot: "bg-rose-500"   },
            ].map(s => (
              <div key={s.label} className={`${s.bg} border ${s.border} rounded-2xl px-4 py-3 flex items-center gap-2`}>
                <div className={`w-2 h-2 rounded-full ${s.dot} shrink-0`} />
                <div>
                  <div className={`text-xl font-black ${s.color}`}>{s.count}</div>
                  <div className="text-xs text-zinc-500">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Filters Bar */}
          <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 overflow-hidden mb-4">
            <div className="p-4 flex flex-col sm:flex-row gap-3 border-b border-zinc-100">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search by title, slug, route..."
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              {/* Status filter */}
              <div className="relative">
                <select
                  className="appearance-none pl-4 pr-9 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 cursor-pointer"
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value as FilterStatus)}
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="archived">Archived</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
              </div>

              {/* Type filter */}
              <div className="relative">
                <select
                  className="appearance-none pl-4 pr-9 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 cursor-pointer"
                  value={filterType}
                  onChange={e => setFilterType(e.target.value as FilterType)}
                >
                  <option value="all">All Types</option>
                  <option value="system">System</option>
                  <option value="custom">Custom</option>
                  <option value="legal">Legal</option>
                  <option value="landing">Landing</option>
                  <option value="marketing">Marketing</option>
                  <option value="blog">Blog</option>
                  <option value="invitation">Invitation</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
              </div>

              <button onClick={loadPages} className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-colors" title="Refresh">
                <RefreshCw className="w-4 h-4 text-zinc-500" />
              </button>
            </div>

            {/* Bulk Actions */}
            {selected.size > 0 && (
              <div className="px-4 py-3 bg-indigo-50 border-b border-indigo-100 flex items-center gap-3 flex-wrap">
                <span className="text-sm font-semibold text-indigo-700">{selected.size} selected</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleBulkAction("publish")}
                    disabled={bulkOp}
                    className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Globe className="w-3.5 h-3.5" /> Publish
                  </button>
                  <button
                    onClick={() => handleBulkAction("unpublish")}
                    disabled={bulkOp}
                    className="px-3 py-1.5 bg-zinc-600 hover:bg-zinc-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Unpublish
                  </button>
                  <button
                    onClick={() => handleBulkAction("delete")}
                    disabled={bulkOp}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
                <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-zinc-500 hover:text-zinc-700">
                  Clear
                </button>
              </div>
            )}

            {/* Table */}
            {loading ? (
              <div className="p-16 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              </div>
            ) : filteredPages.length === 0 ? (
              <div className="p-16 text-center">
                <FileText className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
                <p className="text-zinc-500 font-medium">No pages found.</p>
                <p className="text-zinc-400 text-sm mt-1">Try adjusting your search or click <strong>Auto-Discover Routes</strong> to scan all website pages.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500 uppercase tracking-wider">
                      <th className="py-3.5 px-4 w-10">
                        <button onClick={selectAll} className="text-zinc-400 hover:text-indigo-600">
                          {selected.size === filteredPages.length && filteredPages.length > 0
                            ? <CheckSquare className="w-4 h-4" />
                            : <Square className="w-4 h-4" />}
                        </button>
                      </th>
                      <th className="py-3.5 px-4 font-semibold">Page</th>
                      <th className="py-3.5 px-4 font-semibold hidden lg:table-cell">URL / Route</th>
                      <th className="py-3.5 px-4 font-semibold hidden md:table-cell">Type</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold hidden xl:table-cell">Visibility</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                      {filteredPages.map(page => {
                        const typeInfo = PAGE_TYPE_LABELS[page.pageType || "custom"] || PAGE_TYPE_LABELS.custom;
                        const statusInfo = STATUS_LABELS[page.status] || STATUS_LABELS.draft;
                        const isSelected = selected.has(page.id!);

                      return (
                        <tr
                          key={page.id}
                          className={`hover:bg-zinc-50 transition-colors ${isSelected ? "bg-indigo-50/50" : ""}`}
                        >
                          {/* Checkbox */}
                          <td className="py-4 px-4">
                            <button onClick={() => toggleSelect(page.id!)} className="text-zinc-300 hover:text-indigo-500">
                              {isSelected ? <CheckSquare className="w-4 h-4 text-indigo-600" /> : <Square className="w-4 h-4" />}
                            </button>
                          </td>

                          {/* Page Title */}
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2 min-w-[180px]">
                              <div>
                                <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
                                  {page.title}
                                  {page.isProtected && (
                                    <span title="Protected System Page"><ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" /></span>
                                  )}
                                </div>
                                <div className="text-xs text-zinc-400 mt-0.5">{page.internalName || page.title}</div>
                              </div>
                            </div>
                          </td>

                          {/* URL */}
                          <td className="py-4 px-4 hidden lg:table-cell">
                            <div className="text-sm font-mono text-indigo-600">/{page.slug}</div>
                            {page.systemRoute && page.systemRoute !== "/" + page.slug && (
                              <div className="text-xs text-zinc-400 mt-0.5">{page.systemRoute}</div>
                            )}
                          </td>

                          {/* Type */}
                          <td className="py-4 px-4 hidden md:table-cell">
                            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${typeInfo.color}`}>
                              {typeInfo.label}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${statusInfo.color}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                              {statusInfo.label}
                            </span>
                          </td>

                          {/* Visibility */}
                          <td className="py-4 px-4 hidden xl:table-cell">
                            <div className="flex gap-2 flex-wrap">
                              {page.showInSitemap !== false && (
                                <span className="px-2 py-0.5 bg-green-50 text-green-600 rounded text-[10px] font-semibold">Sitemap</span>
                              )}
                              {page.indexing !== false && (
                                <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-semibold">Indexed</span>
                              )}
                              {page.showHeader !== false && (
                                <span className="px-2 py-0.5 bg-zinc-100 text-zinc-500 rounded text-[10px] font-semibold">Header</span>
                              )}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-4">
                            <div className="flex items-center justify-end gap-1">
                              {/* Preview Live */}
                              {page.status === "published" && (
                                <a
                                  href={"/" + (page.slug === "/" ? "" : page.slug)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 text-zinc-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                  title="View Live"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}

                              {/* Edit */}
                              <Link
                                href={"/admin/pages/" + page.id + "/edit"}
                                className="p-2 text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title="Edit"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </Link>

                              {/* Duplicate */}
                              <button
                                onClick={() => handleDuplicate(page)}
                                className="p-2 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Duplicate"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>

                              {/* Publish / Unpublish toggle */}
                              {page.status === "published" ? (
                                <button
                                  onClick={() => handleUnpublish(page.id!)}
                                  className="p-2 text-zinc-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                                  title="Unpublish (set to draft)"
                                >
                                  <EyeOff className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handlePublish(page.id!)}
                                  className="p-2 text-zinc-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                  title="Publish"
                                >
                                  <Globe className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Delete */}
                              <button
                                onClick={() => handleDelete(page.id, page.isProtected)}
                                disabled={page.isProtected}
                                className={`p-2 rounded-lg transition-colors ${page.isProtected ? "text-zinc-200 cursor-not-allowed" : "text-zinc-400 hover:text-red-600 hover:bg-red-50"}`}
                                title={page.isProtected ? "Protected – cannot delete" : "Delete"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Footer count */}
                <div className="px-4 py-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-400">
                  <span>Showing {filteredPages.length} of {pages.length} pages</span>
                  <span>{selected.size > 0 ? `${selected.size} selected` : ""}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
