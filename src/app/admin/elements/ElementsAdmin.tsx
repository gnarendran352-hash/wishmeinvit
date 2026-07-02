"use client";
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Loader2, Plus, Trash2, Eye, EyeOff, RefreshCw,
  X, AlertCircle, Upload, Layers, Check, Edit2, GripVertical,
} from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";
import {
  getAllElementsAdmin, createElement, updateElement, deleteElement,
} from "@/lib/api";
import type { FirestoreElement, ElementCategory } from "@/lib/adminTypes";

/* ── Category config ── */
const CATEGORIES: { value: ElementCategory; label: string; emoji: string }[] = [
  { value: "frames",     label: "Frames",      emoji: "🖼️" },
  { value: "borders",    label: "Borders",     emoji: "📐" },
  { value: "decor",      label: "Decor",       emoji: "🌸" },
  { value: "floral",     label: "Floral",      emoji: "💐" },
  { value: "religious",  label: "Religious",   emoji: "🕉️" },
  { value: "abstract",   label: "Abstract",    emoji: "✨" },
  { value: "festive",    label: "Festive",     emoji: "🎊" },
  { value: "nature",     label: "Nature",      emoji: "🌿" },
  { value: "backgrounds",label: "Backgrounds", emoji: "🎨" },
  { value: "other",      label: "Other",       emoji: "📌" },
];

/* ── Compress image to base64 ── */
/** Check if a PNG image has any transparent pixels */
function hasTransparency(img: HTMLImageElement): boolean {
  const c = document.createElement("canvas");
  c.width = Math.min(img.width, 64); c.height = Math.min(img.height, 64);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < d.length; i += 4) { if (d[i] < 250) return true; }
  return false;
}

/**
 * Smart multi-pass compression.
 * Tries progressively smaller sizes and lower quality until
 * the base64 result is under maxKB. Works for any image type.
 */
async function smartCompress(file: File, maxKB = 700): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
        const transparent = isPng ? hasTransparency(img) : false;

        // Passes: [maxPx, quality]
        const passes: [number, number][] = [
          [512, 0.85],
          [400, 0.80],
          [300, 0.72],
          [250, 0.65],
          [200, 0.60],
          [150, 0.55],
        ];

        const tryPass = (idx: number): void => {
          if (idx >= passes.length) {
            // Last resort: 100px JPEG
            const c = document.createElement("canvas");
            c.width = 100; c.height = Math.round(100 * img.height / img.width);
            c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/jpeg", 0.5));
            return;
          }
          const [maxPx, quality] = passes[idx];
          const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          c.getContext("2d")!.drawImage(img, 0, 0, w, h);
          // Use PNG only if transparent, otherwise JPEG (much smaller)
          const fmt = transparent ? "image/png" : "image/jpeg";
          const result = c.toDataURL(fmt, transparent ? undefined : quality);
          const kb = Math.round(result.length / 1024);
          if (kb <= maxKB || transparent) {
            resolve(result);
          } else {
            tryPass(idx + 1);
          }
        };

        tryPass(0);
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}


export default function ElementsAdmin() {
  const [authed,      setAuthed]      = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [uid,         setUid]         = useState("");
  const [elements,    setElements]    = useState<FirestoreElement[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [success,     setSuccess]     = useState("");

  // Upload form state
  const [showUpload,   setShowUpload]   = useState(false);
  const [uploadName,   setUploadName]   = useState("");
  const [uploadCat,    setUploadCat]    = useState<ElementCategory>("religious");
  const [uploadFile,   setUploadFile]   = useState<File | null>(null);
  const [uploadPreview,setUploadPreview] = useState<string | null>(null);
  const [uploadIsPremium, setUploadIsPremium] = useState(false);
  const [uploading,    setUploading]    = useState(false);
  const [filterCat,    setFilterCat]    = useState<ElementCategory | "all">("all");
  const [editingId,    setEditingId]    = useState<string | null>(null);
  const [editName,     setEditName]     = useState("");
  const [deletingId,   setDeletingId]   = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
    try {
      const data = await getAllElementsAdmin();
      setElements(data);
    } catch { setError("Failed to load elements."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  /* Handle file pick */
  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFile(file);
    const reader = new FileReader();
    reader.onload = ev => setUploadPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    // Auto-fill name from filename
    if (!uploadName) {
      setUploadName(file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
    }
  };

  /* Handle drop */
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    setUploadFile(file);
    const reader = new FileReader();
    reader.onload = ev => setUploadPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    if (!uploadName) setUploadName(file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
  };

  /* Upload element */
  const handleUpload = async () => {
    if (!uploadFile || !uploadName.trim()) { setError("Name and image are required."); return; }
    setUploading(true); setError("");
    try {
      // Smart multi-pass compression — auto-shrinks until it fits storage limit (~700KB max)
      const base64 = await smartCompress(uploadFile, 700);
      const sizeKB = Math.round(base64.length / 1024);
      console.log(`Element compressed to ${sizeKB}KB`);

      const newEl: Omit<FirestoreElement, "id" | "createdAt"> = {
        name: uploadName.trim(),
        category: uploadCat,
        imageBase64: base64,
        sortOrder: elements.length,
        isVisible: true,
        isPremium: uploadIsPremium,
      };
      const id = (await createElement(newEl)) as any;
      setElements(prev => [...prev, { ...(id || newEl), createdAt: null }]);
      setSuccess(`"${uploadName}" uploaded! (${sizeKB}KB)`);
      setShowUpload(false);
      setUploadName(""); setUploadCat("religious"); setUploadFile(null); setUploadPreview(null); setUploadIsPremium(false);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Element upload error:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Upload failed: ${msg}`);
    }
    finally { setUploading(false); }
  };

  /* Toggle visibility */
  const toggleVisibility = async (el: FirestoreElement) => {
    try {
      await updateElement(el.id!, { isVisible: !el.isVisible });
      setElements(prev => prev.map(e => e.id === el.id ? { ...e, isVisible: !e.isVisible } : e));
    } catch { setError("Failed to update visibility."); }
  };

  /* Save name edit */
  const saveEdit = async (el: FirestoreElement) => {
    if (!editName.trim()) return;
    try {
      await updateElement(el.id!, { name: editName.trim() });
      setElements(prev => prev.map(e => e.id === el.id ? { ...e, name: editName.trim() } : e));
      setEditingId(null);
    } catch { setError("Failed to update name."); }
  };

  /* Delete */
  const handleDelete = async (el: FirestoreElement) => {
    setDeletingId(el.id!);
    try {
      await deleteElement(el.id!);
      setElements(prev => prev.filter(e => e.id !== el.id));
      setSuccess(`"${el.name}" deleted.`);
      setTimeout(() => setSuccess(""), 2500);
    } catch (err) {
      console.error("Element delete error:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Delete failed: ${msg}`);
    }
    finally { setDeletingId(null); }
  };

  const filtered = filterCat === "all" ? elements : elements.filter(e => e.category === filterCat);

  if (authLoading) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F4F1] flex">
      <AdminSidebar active="/admin/elements" />

      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        {/* Top bar */}
        <div className="bg-white border-b border-zinc-100 px-4 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
          <div>
            <h1 className="text-lg lg:text-xl font-extrabold text-[#1a0a0c] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#722F37]" />Elements
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5 hidden sm:block">{elements.length} elements &middot; icons, florals, symbols</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} disabled={loading}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-all">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button onClick={() => setShowUpload(true)}
              className="flex items-center gap-1.5 px-3 lg:px-4 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-xs font-bold hover:brightness-110 transition-all shadow-sm">
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload Element</span>
              <span className="sm:hidden">Upload</span>
            </button>
          </div>
        </div>

        <div className="p-4 lg:p-8">
          {/* Alerts */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
              <button onClick={() => setError("")} className="ml-auto"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          {success && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 flex items-center gap-2">
              <Check className="w-4 h-4 flex-shrink-0" />{success}
            </div>
          )}

          {/* Category filter tabs */}
          <div className="flex items-center gap-2 mb-6 flex-wrap">
            <button onClick={() => setFilterCat("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterCat === "all" ? "bg-[#722F37] text-white" : "bg-white border border-zinc-200 text-zinc-600 hover:border-[#722F37]/40"}`}>
              All ({elements.length})
            </button>
            {CATEGORIES.map(c => {
              const count = elements.filter(e => e.category === c.value).length;
              return (
                <button key={c.value} onClick={() => setFilterCat(c.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filterCat === c.value ? "bg-[#722F37] text-white" : "bg-white border border-zinc-200 text-zinc-600 hover:border-[#722F37]/40"}`}>
                  {c.emoji} {c.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Elements grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-[#722F37] animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-2xl border border-zinc-100 border-dashed">
              <div className="w-16 h-16 bg-zinc-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Layers className="w-8 h-8 text-zinc-300" />
              </div>
              <p className="text-zinc-400 font-bold">No elements {filterCat !== "all" ? `in ${filterCat}` : "uploaded yet"}</p>
              <p className="text-zinc-300 text-sm mt-1">Upload Ganesh icons, florals, borders — anything!</p>
              <button onClick={() => setShowUpload(true)}
                className="mt-4 px-5 py-2.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold">
                Upload First Element
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {filtered.map(el => (
                <div key={el.id}
                  className={`bg-white rounded-2xl border shadow-sm overflow-hidden group transition-all hover:shadow-md ${
                    el.isVisible ? "border-zinc-100" : "border-zinc-200 opacity-60"
                  }`}>
                  {/* Thumbnail */}
                  <div className="aspect-square bg-[#FAFAF8] flex items-center justify-center p-3 relative overflow-hidden">
                    <img src={el.imageBase64} alt={el.name}
                      className="max-w-full max-h-full object-contain" />
                    {!el.isVisible && (
                      <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                        <EyeOff className="w-5 h-5 text-zinc-400" />
                      </div>
                    )}
                    {/* Desktop hover overlay (invisible on touch) */}
                    <div className="hidden md:flex absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-all items-center justify-center gap-2">
                      <button onClick={() => toggleVisibility(el)} title={el.isVisible ? "Hide" : "Show"}
                        className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-zinc-50">
                        {el.isVisible ? <EyeOff className="w-3.5 h-3.5 text-zinc-600" /> : <Eye className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                      <button onClick={() => { setEditingId(el.id!); setEditName(el.name); }} title="Rename"
                        className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-zinc-50">
                        <Edit2 className="w-3.5 h-3.5 text-blue-600" />
                      </button>
                      <button onClick={() => handleDelete(el)} disabled={deletingId === el.id} title="Delete"
                        className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-red-50">
                        {deletingId === el.id
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin text-red-500" />
                          : <Trash2 className="w-3.5 h-3.5 text-red-500" />}
                      </button>
                    </div>
                  </div>

                  {/* Name & category */}
                  <div className="p-2.5">
                    {editingId === el.id ? (
                      <div className="flex gap-1">
                        <input autoFocus value={editName} onChange={e => setEditName(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") saveEdit(el); if (e.key === "Escape") setEditingId(null); }}
                          className="flex-1 text-xs border border-zinc-200 rounded-lg px-2 py-1 focus:outline-none focus:border-[#722F37]" />
                        <button onClick={() => saveEdit(el)} className="p-1 bg-emerald-50 rounded-lg">
                          <Check className="w-3 h-3 text-emerald-600" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-zinc-700 truncate" title={el.name}>{el.name}</p>
                    )}
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[9px] text-zinc-400 capitalize">{typeof el.category === "string" ? el.category : (el.category as any)?.name ?? ""}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        el.isVisible ? "bg-emerald-50 text-emerald-600" : "bg-zinc-100 text-zinc-400"
                      }`}>{el.isVisible ? "Visible" : "Hidden"}</span>
                    </div>
                    {/* Mobile action bar — always visible on touch devices */}
                    <div className="md:hidden flex gap-1 mt-2">
                      <button onClick={() => toggleVisibility(el)}
                        className={`flex-1 py-1.5 rounded-lg text-[9px] font-bold flex items-center justify-center gap-0.5 ${
                          el.isVisible ? "bg-zinc-100 text-zinc-500" : "bg-emerald-50 text-emerald-600"
                        }`}>
                        {el.isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {el.isVisible ? "Hide" : "Show"}
                      </button>
                      <button onClick={() => { setEditingId(el.id!); setEditName(el.name); }}
                        className="flex-1 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-bold flex items-center justify-center gap-0.5">
                        <Edit2 className="w-3 h-3" />Rename
                      </button>
                      <button onClick={() => handleDelete(el)} disabled={deletingId === el.id}
                        className="flex-1 py-1.5 bg-red-50 text-red-500 rounded-lg text-[9px] font-bold flex items-center justify-center gap-0.5">
                        {deletingId === el.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                        Del
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowUpload(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl p-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-extrabold text-[#1a0a0c] flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#722F37]" />Upload Element
              </h2>
              <button onClick={() => setShowUpload(false)} className="p-1.5 hover:bg-zinc-100 rounded-full">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>

            {/* Drop zone */}
            <div
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              className="w-full h-40 border-2 border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-[#722F37]/40 hover:bg-[#722F37]/3 transition-all mb-5 relative overflow-hidden">
              {uploadPreview ? (
                <img src={uploadPreview} alt="preview" className="h-full w-full object-contain p-2" />
              ) : (
                <>
                  <Upload className="w-8 h-8 text-zinc-300 mb-2" />
                  <p className="text-sm text-zinc-400 font-medium">Drop image here or click to browse</p>
                  <p className="text-xs text-zinc-300 mt-1">PNG, JPG, WebP · Max 5MB · Will auto-compress</p>
                </>
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFilePick} />
            </div>

            {/* Name */}
            <div className="mb-4">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Element Name *</label>
              <input value={uploadName} onChange={e => setUploadName(e.target.value)}
                placeholder="e.g. Ganesh Icon, Rose Border..."
                className="w-full px-4 py-2.5 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#722F37]/50" />
            </div>

            {/* Category */}
            <div className="mb-6">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">Category *</label>
              <div className="grid grid-cols-4 gap-2">
                {CATEGORIES.map(c => (
                  <button key={c.value} onClick={() => setUploadCat(c.value)}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-center transition-all ${
                      uploadCat === c.value
                        ? "border-[#722F37] bg-[#722F37]/8 shadow-sm"
                        : "border-zinc-100 hover:border-zinc-300 bg-white"
                    }`}>
                    <span className="text-lg">{c.emoji}</span>
                    <span className={`text-[9px] font-bold ${uploadCat === c.value ? "text-[#722F37]" : "text-zinc-500"}`}>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Premium Toggle */}
            <div className="mb-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={uploadIsPremium} onChange={(e) => setUploadIsPremium(e.target.checked)} className="accent-[#722F37] w-4 h-4 rounded" />
                <span className="text-sm font-semibold text-zinc-700 flex items-center gap-1">Mark as Premium Element</span>
              </label>
              <p className="text-xs text-zinc-400 mt-1 ml-6">If a free template uses a premium element, the template becomes premium.</p>
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl mb-4 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />{error}
              </p>
            )}

            <div className="flex gap-3">
              <button onClick={() => setShowUpload(false)}
                className="flex-1 py-3 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50">
                Cancel
              </button>
              <button onClick={handleUpload} disabled={uploading || !uploadFile || !uploadName.trim()}
                className="flex-1 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold hover:shadow-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                {uploading ? <><Loader2 className="w-4 h-4 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4" />Upload Element</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
