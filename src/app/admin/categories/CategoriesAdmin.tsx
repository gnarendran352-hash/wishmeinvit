"use client";
import React, { useEffect, useState, useCallback } from "react";
import {
  Loader2, Plus, Edit2, Trash2, Eye, EyeOff, AlertCircle, X,
  Tag, Check, GripVertical,
} from "lucide-react";
import { getAllCategories, createCategory, updateCategory, deleteCategory } from "@/lib/api";
import type { FirestoreCategory } from "@/lib/adminTypes";
import { AdminSidebar } from "../AdminDashboard";

const ICONS = ["💍","🥂","💝","✝️","🪷","🌙","📅","✨","🏛️","💐","🎊","🎈","🌹","🕊️","👑","🎵","🌺","🪻","🌸","🎶"];

export default function CategoriesAdmin() {
  const [uid,         setUid]         = useState("");
  const [authed,      setAuthed]      = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [categories,  setCategories]  = useState<FirestoreCategory[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [saving,      setSaving]      = useState(false);
  const [editId,      setEditId]      = useState<string | null>(null);
  const [showForm,    setShowForm]    = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", icon: "💍", isVisible: true, sortOrder: 0 });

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
          setUid(data.user.uid); setAuthed(true); setAuthLoading(false);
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

  const load = useCallback(async () => {
    setLoading(true);
    try { setCategories(await getAllCategories()); }
    catch { setError("Failed to load categories."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  const slugify = (s: string) => s.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

  const openNew = () => {
    setEditId(null);
    setForm({ name: "", slug: "", icon: "💍", isVisible: true, sortOrder: categories.length });
    setShowForm(true);
  };

  const openEdit = (cat: FirestoreCategory) => {
    setEditId(cat.id!);
    setForm({ name: cat.name, slug: cat.slug, icon: cat.icon, isVisible: cat.isVisible, sortOrder: cat.sortOrder });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true); setError("");
    try {
      const data = { ...form, slug: form.slug || slugify(form.name) };
      if (editId) {
        await updateCategory({ ...data, id: editId });
        setCategories(p => p.map(c => c.id === editId ? { ...c, ...data } : c));
      } else {
        const newCat = await createCategory(data) as any;
        setCategories(p => [...p, { id: newCat?.id || crypto.randomUUID(), ...data, createdAt: null }]);
      }
      setShowForm(false);
    } catch { setError("Failed to save category."); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"? This cannot be undone.`)) return;
    try {
      await deleteCategory(id);
      setCategories(p => p.filter(c => c.id !== id));
    } catch { setError("Delete failed."); }
  };

  const toggleVisible = async (cat: FirestoreCategory) => {
    try {
      await updateCategory({ ...cat, isVisible: !cat.isVisible });
      setCategories(p => p.map(c => c.id === cat.id ? { ...c, isVisible: !c.isVisible } : c));
    } catch { setError("Update failed."); }
  };

  if (authLoading) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/categories" />

      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        {/* Top bar */}
        <div className="bg-white border-b border-zinc-100 px-4 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
          <div>
            <h1 className="text-lg lg:text-xl font-extrabold text-[#1a0a0c]">Categories</h1>
            <p className="text-xs text-zinc-400 mt-0.5 hidden sm:block">{categories.length} categories · Controls template filter tabs on public site</p>
          </div>
          <button onClick={openNew}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold shadow-sm hover:brightness-110 hover:-translate-y-0.5 transition-all">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Category</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>

        <div className="p-4 lg:p-8">
          {error && (
            <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
              <button onClick={() => setError("")} className="ml-auto"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Form Modal */}
          {showForm && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl p-6 lg:p-8 w-full max-w-md shadow-2xl border border-zinc-100 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-extrabold text-[#1a0a0c]">{editId ? "Edit" : "New"} Category</h3>
                  <button onClick={() => setShowForm(false)} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors">
                    <X className="w-4 h-4 text-zinc-400" />
                  </button>
                </div>

                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Name *</label>
                    <input value={form.name}
                      onChange={e => setForm(p => ({ ...p, name: e.target.value, slug: editId ? p.slug : slugify(e.target.value) }))}
                      placeholder="Wedding, Reception, Engagement..."
                      autoFocus
                      className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-[#722F37] focus:ring-2 focus:ring-[#722F37]/10 transition-all" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Slug (URL key)</label>
                    <input value={form.slug}
                      onChange={e => setForm(p => ({ ...p, slug: e.target.value }))}
                      placeholder="wedding"
                      className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-[#722F37] focus:ring-2 focus:ring-[#722F37]/10 transition-all" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Icon</label>
                    <div className="flex flex-wrap gap-2 p-3 bg-zinc-50 rounded-xl">
                      {ICONS.map(ico => (
                        <button key={ico} type="button" onClick={() => setForm(p => ({ ...p, icon: ico }))}
                          className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                            form.icon === ico ? "bg-[#722F37]/10 ring-2 ring-[#722F37] scale-110" : "bg-white hover:bg-zinc-100 shadow-sm"
                          }`}>{ico}</button>
                      ))}
                    </div>
                    <p className="text-xs text-zinc-400 mt-1.5">Selected: <span className="text-lg">{form.icon}</span></p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Sort Order</label>
                      <input type="number" value={form.sortOrder}
                        onChange={e => setForm(p => ({ ...p, sortOrder: +e.target.value }))}
                        className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#722F37] transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Visibility</label>
                      <button type="button"
                        onClick={() => setForm(p => ({ ...p, isVisible: !p.isVisible }))}
                        className={`w-full py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                          form.isVisible ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-zinc-50 text-zinc-500 border border-zinc-200"
                        }`}>
                        {form.isVisible ? <><Eye className="w-3.5 h-3.5" /> Visible</> : <><EyeOff className="w-3.5 h-3.5" /> Hidden</>}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setShowForm(false)}
                    className="flex-1 py-3 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50 transition-all">
                    Cancel
                  </button>
                  <button onClick={handleSave} disabled={saving || !form.name.trim()}
                    className="flex-1 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-sm">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    {saving ? "Saving..." : (editId ? "Save Changes" : "Create Category")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="text-center">
                <Loader2 className="w-8 h-8 text-[#722F37] animate-spin mx-auto mb-3" />
                <p className="text-zinc-400 text-sm">Loading categories...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Info banner */}
              <div className="mb-6 p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
                <Tag className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold text-amber-800">How categories work</p>
                  <p className="text-xs text-amber-600 mt-0.5">Categories appear as filter tabs on the public Templates page. Visible categories show; hidden ones are archived. Sort order controls tab sequence.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {categories.map((cat, i) => (
                  <div key={cat.id} className="bg-white rounded-2xl border border-zinc-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-zinc-50 to-zinc-100 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform duration-300">
                            {cat.icon}
                          </div>
                          <div>
                            <p className="font-extrabold text-[#1a0a0c]">{cat.name}</p>
                            <p className="text-xs text-zinc-400 font-mono mt-0.5">/{cat.slug}</p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-full flex-shrink-0 ${
                          cat.isVisible ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-zinc-100 text-zinc-400"
                        }`}>
                          {cat.isVisible ? "● Visible" : "○ Hidden"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-zinc-50">
                        <span className="text-xs text-zinc-400 flex items-center gap-1">
                          <GripVertical className="w-3 h-3" />Order #{cat.sortOrder}
                        </span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => toggleVisible(cat)} title={cat.isVisible ? "Hide" : "Show"}
                            className={`p-2 rounded-lg transition-all ${cat.isVisible ? "text-emerald-500 hover:bg-emerald-50" : "text-zinc-400 hover:bg-zinc-100"}`}>
                            {cat.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={() => openEdit(cat)} title="Edit"
                            className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-all">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDelete(cat.id!, cat.name)} title="Delete"
                            className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-all">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Add new card */}
                <button onClick={openNew}
                  className="bg-white rounded-2xl border-2 border-dashed border-zinc-200 hover:border-[#722F37]/40 p-5 flex flex-col items-center justify-center gap-3 min-h-[140px] transition-all hover:bg-[#722F37]/3 group">
                  <div className="w-10 h-10 bg-zinc-100 group-hover:bg-[#722F37]/10 rounded-full flex items-center justify-center transition-colors">
                    <Plus className="w-5 h-5 text-zinc-400 group-hover:text-[#722F37]" />
                  </div>
                  <p className="text-sm font-bold text-zinc-400 group-hover:text-[#722F37] transition-colors">Add Category</p>
                </button>

                {categories.length === 0 && !loading && (
                  <div className="col-span-full text-center py-16">
                    <Tag className="w-10 h-10 mx-auto text-zinc-200 mb-3" />
                    <p className="text-zinc-500 font-semibold">No categories yet</p>
                    <p className="text-zinc-400 text-sm mt-1">Click "Add Category" to create your first one.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
