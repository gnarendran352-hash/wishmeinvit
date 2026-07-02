"use client";
/* =============================================
   SUPABASE TEMPLATES ADMIN PAGE
   /admin/templates  →  "ZIP Templates" tab
   Lists, filters, publishes, and deletes Supabase templates
   ============================================= */

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Plus, Search, Globe, EyeOff, Trash2, Edit2, ExternalLink,
  AlertCircle, Check, X, Loader2, Tag, Calendar, LayoutGrid,
  Upload, RefreshCw, Eye, Archive, Settings, Copy,
} from "lucide-react";
import {
  getAllTemplatesAdmin, setTemplateStatus, deleteTemplate,
  updateTemplate, createTemplate,
} from "@/lib/api";
import { deleteTemplateFiles } from "@/lib/storageClient";
import type { WebsiteTemplate, TemplateStatus } from "@/lib/adminTypes";
import TemplateUploadModal from "./TemplateUploadModal";
import { AdminSidebar } from "../AdminDashboard";

/* ── Status badge styles ── */
const STATUS_STYLE: Record<TemplateStatus, string> = {
  draft:     "bg-amber-50  text-amber-700  border-amber-100",
  published: "bg-emerald-50 text-emerald-700 border-emerald-100",
  hidden:    "bg-zinc-50   text-zinc-500   border-zinc-100",
  archived:  "bg-rose-50   text-rose-700   border-rose-100",
};

const STATUS_ICON: Record<TemplateStatus, React.ReactNode> = {
  draft:     <Edit2    className="w-3 h-3" />,
  published: <Globe    className="w-3 h-3" />,
  hidden:    <EyeOff   className="w-3 h-3" />,
  archived:  <Archive  className="w-3 h-3" />,
};

const CATEGORIES = [
  "All", "Wedding", "Reception", "Engagement", "Christian Wedding",
  "Tamil Wedding", "Muslim Wedding", "Save The Date", "Modern", "Traditional",
];

/* ═══════════════════════════════════════════════════
   TEMPLATE CARD
═══════════════════════════════════════════════════ */
function TemplateCard({
  template,
  onStatusChange,
  onDelete,
  onEdit,
}: {
  template:       WebsiteTemplate;
  onStatusChange: (id: string, s: TemplateStatus) => void;
  onDelete:       (id: string) => void;
  onEdit:         (t: WebsiteTemplate) => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Delete "${template.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    if (template.id) await onDelete(template.id);
    setDeleting(false);
  };

  const nextStatus = (cur: TemplateStatus): TemplateStatus => {
    if (cur === "draft")     return "published";
    if (cur === "published") return "hidden";
    return "draft";
  };
  const nextLabel = (cur: TemplateStatus) =>
    cur === "draft" ? "Publish" : cur === "published" ? "Hide" : "Draft";

  return (
    <div className="group bg-white rounded-2xl border border-zinc-100 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      {/* Preview */}
      <div className="relative aspect-[9/16] bg-gradient-to-br from-zinc-100 to-zinc-200 overflow-hidden">
        {(template.preview_url || template.thumbnailUrl || template.previewUrl) ? (
          <img src={template.preview_url || template.thumbnailUrl || template.previewUrl} alt={template.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <LayoutGrid className="w-10 h-10 text-zinc-300" />
          </div>
        )}
        {/* Status badge */}
        <div className={`absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_STYLE[template.status]}`}>
          {STATUS_ICON[template.status]} {template.status}
        </div>
        {/* Action overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100 gap-2">
          <Link href={`/editor/${template.id}`} target="_blank"
            className="w-9 h-9 rounded-xl bg-white/90 flex items-center justify-center shadow-md hover:bg-white transition-colors" title="Preview">
            <Eye className="w-4 h-4 text-zinc-700" />
          </Link>
          <Link href={`/admin/template-editor?id=${template.id}`} target="_blank"
            className="w-9 h-9 rounded-xl bg-emerald-500/90 flex items-center justify-center shadow-md hover:bg-emerald-500 transition-colors" title="Edit in Admin Editor">
            <Edit2 className="w-4 h-4 text-white" />
          </Link>
          <button onClick={() => onEdit(template)}
            className="w-9 h-9 rounded-xl bg-white/90 flex items-center justify-center shadow-md hover:bg-white transition-colors" title="Edit metadata">
            <Settings className="w-4 h-4 text-zinc-700" />
          </button>
          <button onClick={handleDelete} disabled={deleting}
            className="w-9 h-9 rounded-xl bg-red-500/90 flex items-center justify-center shadow-md hover:bg-red-500 transition-colors">
            {deleting ? <Loader2 className="w-4 h-4 text-white animate-spin" /> : <Trash2 className="w-4 h-4 text-white" />}
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="font-bold text-zinc-800 text-sm truncate">{template.name}</p>
        <div className="flex items-center gap-1.5 mt-1.5 mb-1">
          <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded shadow-sm border border-zinc-200">
            {template.id ? template.id.slice(0, 8) + "..." : "Draft"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 mt-1">
          <Tag className="w-3 h-3 text-zinc-300" />
          <span className="text-xs text-zinc-400">{typeof template.category === "string" ? template.category : (template.category as any)?.name ?? ""}</span>
          <span className="text-zinc-200 mx-0.5">·</span>
          <Calendar className="w-3 h-3 text-zinc-300" />
          <span className="text-xs text-zinc-400">{new Date((template as any).createdAt || (template as any).created_at || "").toLocaleDateString()}</span>
        </div>
        {template.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {template.tags.slice(0, 3).map(t => (
              <span key={t} className="px-1.5 py-0.5 bg-zinc-50 text-zinc-400 rounded-md text-[10px] border border-zinc-100">{t}</span>
            ))}
          </div>
        )}
        {/* Status toggle */}
        <button
          onClick={() => template.id && onStatusChange(template.id, nextStatus(template.status))}
          className={`mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition-colors border ${
            template.status === "draft"
              ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100"
              : template.status === "published"
              ? "bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100"
              : "bg-zinc-50 text-zinc-600 border-zinc-100 hover:bg-zinc-100"
          }`}>
          {nextLabel(template.status)}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   EDIT MODAL
═══════════════════════════════════════════════════ */
function EditModal({ template, onSave, onClose }: {
  template: WebsiteTemplate;
  onSave:   (id: string, name: string, category: string, tags: string[]) => Promise<void>;
  onClose:  () => void;
}) {
  const [name,     setName]     = useState(template.name);
  const [category, setCategory] = useState(template.category);
  const [tags,     setTags]     = useState(template.tags?.join(", ") ?? "");
  const [saving,   setSaving]   = useState(false);

  const CATEGORY_OPTIONS = [
    "Wedding", "Reception", "Engagement", "Christian Wedding",
    "Tamil Wedding", "Muslim Wedding", "Save The Date", "Modern", "Traditional",
  ];

  const handleSave = async () => {
    setSaving(true);
    if (!template.id) { setSaving(false); return; }
    await onSave(template.id, name, category, tags.split(",").map((t: string) => t.trim()).filter(Boolean));
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-zinc-900">Edit Template</h3>
          <button onClick={onClose} className="w-7 h-7 rounded-full bg-zinc-100 flex items-center justify-center hover:bg-zinc-200"><X className="w-3.5 h-3.5" /></button>
        </div>
        <div>
          <label className="text-xs font-bold text-zinc-500 block mb-1">Name</label>
          <input value={name} onChange={e => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20" />
        </div>
        <div>
          <label className="text-xs font-bold text-zinc-500 block mb-1">Category</label>
          <select value={category} onChange={e => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 bg-white">
            {CATEGORY_OPTIONS.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-bold text-zinc-500 block mb-1">Tags (comma-separated)</label>
          <input value={tags} onChange={e => setTags(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20"
            placeholder="gold, royal, floral" />
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 py-2 rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-600 hover:bg-zinc-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-1">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════ */
export default function SupabaseTemplatesAdmin({ tabBar }: { tabBar?: React.ReactNode }) {
  const [templates,   setTemplates]   = useState<WebsiteTemplate[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [search,      setSearch]      = useState("");
  const [category,    setCategory]    = useState("All");
  const [statusFilter,setStatusFilter]=     useState<"all" | TemplateStatus>("all");
  const [uploadOpen,  setUploadOpen]  = useState(false);
  const [editTarget,  setEditTarget]  = useState<WebsiteTemplate | null>(null);
  const [refreshing,  setRefreshing]  = useState(false);
  const [toast,       setToast]       = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

   const load = async (showLoader = true) => {
     if (showLoader) setLoading(true);
     else setRefreshing(true);
     setError(null);
     try {
       const data = await getAllTemplatesAdmin(statusFilter === "all" ? undefined : statusFilter);
       setTemplates(data);
     } catch (e) {
       const msg = e instanceof Error ? e.message : "Failed to load templates.";
       setError(msg);
       console.error("Template load error:", e);
     } finally {
       setLoading(false);
       setRefreshing(false);
     }
   };

  useEffect(() => {
    load();

    const interval = setInterval(() => load(false), 30000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") load(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", () => load(false));

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const filtered = useMemo(() => templates.filter(t => {
    const q = search.toLowerCase();
    const name = (t.name || t.title || "").toLowerCase();
    const cat = (t.category || "").toLowerCase();
    const matchesSearch = !q || name.includes(q) || cat.includes(q) || t.tags?.some(tag => (tag || "").toLowerCase().includes(q));
    const matchesCat    = category === "All" || t.category === category;
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  }), [templates, search, category, statusFilter]);

  const handleStatusChange = async (id: string, status: TemplateStatus) => {
    await setTemplateStatus(id, status);
    setTemplates(ts => ts.map(t => t.id === id ? { ...t, status } : t));
    showToast(`Status changed to ${status}`);
  };

  const handleDelete = async (id: string) => {
    await Promise.all([
      deleteTemplate(id),
      deleteTemplateFiles(id),
    ]);
    setTemplates(ts => ts.filter(t => t.id !== id));
    showToast("Template deleted");
  };

  const handleEdit = async (id: string, name: string, category: string, tags: string[]) => {
    await updateTemplate(id, { name, category, tags });
    setTemplates(ts => ts.map(t => t.id === id ? { ...t, name, category, tags } : t));
    showToast("Template updated");
  };

  /* Stats */
  const stats = {
    total:     templates.length,
    published: templates.filter(t => t.status === "published").length,
    draft:     templates.filter(t => t.status === "draft").length,
    hidden:    templates.filter(t => t.status === "hidden").length,
  };

  return (
    <div className="min-h-screen bg-[#F5F4F1] flex">
      <AdminSidebar active="/admin/templates" />
      <div className="flex-1 overflow-y-auto bg-zinc-50 flex flex-col">
        {tabBar && <div className="sticky top-0 z-30">{tabBar}</div>}
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-zinc-900 text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 animate-in slide-in-from-top-2">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-5 lg:px-10 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-zinc-900">ZIP Templates</h1>
            <p className="text-sm text-zinc-400 mt-0.5">Supabase-hosted templates uploaded via ZIP packages</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => load(false)} disabled={refreshing}
              className="p-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 transition-colors">
              <RefreshCw className={`w-4 h-4 text-zinc-500 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button onClick={() => setUploadOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold hover:brightness-105 transition-all shadow-lg shadow-[#722F37]/20">
              <Upload className="w-4 h-4" /> Upload ZIP
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total",     value: stats.total,     color: "bg-zinc-900" },
            { label: "Published", value: stats.published, color: "bg-emerald-600" },
            { label: "Draft",     value: stats.draft,     color: "bg-amber-500" },
            { label: "Hidden",    value: stats.hidden,    color: "bg-zinc-400" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-zinc-100 p-4 shadow-sm">
              <p className="text-xs font-bold text-zinc-400">{s.label}</p>
              <p className="text-2xl font-black text-zinc-900 tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search templates…"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#B76E79]" />
          </div>
          <select value={category} onChange={e => setCategory(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20">
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2.5 rounded-xl border border-zinc-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20">
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="text-center">
              <Loader2 className="w-10 h-10 text-[#722F37] animate-spin mx-auto mb-3" />
              <p className="text-zinc-400 text-sm">Loading templates…</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="font-bold text-red-700 mb-1">Cannot load templates</p>
            <p className="text-sm text-red-500">{error}</p>
            <p className="text-xs text-red-400 mt-3">Make sure your Supabase URL and anon key are set in .env.local</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24">
            <Archive className="w-12 h-12 text-zinc-200 mx-auto mb-3" />
            <p className="font-bold text-zinc-400 mb-1">
              {templates.length === 0 ? "No templates yet" : "No templates match your filter"}
            </p>
            {templates.length === 0 && (
              <button onClick={() => setUploadOpen(true)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold">
                <Plus className="w-4 h-4" /> Upload your first template
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filtered.map(t => (
              <TemplateCard
                key={t.id} template={t}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
                onEdit={t => setEditTarget(t)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Upload modal */}
      <TemplateUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onDone={t => { setTemplates(prev => [t, ...prev]); }}
      />

      {/* Edit modal */}
      {editTarget && (
        <EditModal
          template={editTarget}
          onSave={handleEdit}
          onClose={() => setEditTarget(null)}
        />
      )}
      </div>
    </div>
  );
}
