"use client";
import React, { useEffect, useState, useCallback } from "react";
import { getAllInvitationsAdmin, deleteInvitationAdmin } from "@/lib/api";

import {
  Loader2, Search, Trash2, Eye, X, Mail, ExternalLink,
  Copy, Check, Calendar, MapPin, Heart, RefreshCw, AlertCircle,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";

interface Invitation {
  id: string;
  templateId: string;
  metadata?: {
    brideName?: string;
    groomName?: string;
    weddingDate?: string;
    venue?: string;
    venueAddress?: string;
  };
  invitationUrl?: string;
  createdAt: Date | null;
}

const PAGE_SIZE = 20;

export default function InvitationsAdmin() {
  const [authed,       setAuthed]       = useState(false);
  const [authLoading,  setAuthLoading]  = useState(true);
  const [invitations,  setInvitations]  = useState<Invitation[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState("");
  const [preview,      setPreview]      = useState<Invitation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invitation | null>(null);
  const [deleting,     setDeleting]     = useState(false);
  const [error,        setError]        = useState("");
  const [copied,       setCopied]       = useState<string | null>(null);
  const [page,         setPage]         = useState(1);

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
          setAuthed(true); setAuthLoading(false);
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
      const invs = await getAllInvitationsAdmin();
      setInvitations(invs as Invitation[]);
    } catch { setError("Failed to load invitations."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteInvitationAdmin(deleteTarget.id);
      setInvitations(p => p.filter(i => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch { setError("Delete failed."); }
    finally { setDeleting(false); }
  };

  const copyLink = (inv: Invitation) => {
    navigator.clipboard.writeText(`https://wishmeinvites.com/card/${inv.id}`);
    setCopied(inv.id); setTimeout(() => setCopied(null), 2000);
  };

  const filtered = invitations.filter(inv => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      inv.id.toLowerCase().includes(q) ||
      (inv.metadata?.brideName ?? "").toLowerCase().includes(q) ||
      (inv.metadata?.groomName ?? "").toLowerCase().includes(q) ||
      (inv.metadata?.venue ?? "").toLowerCase().includes(q) ||
      (inv.templateId ?? "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (authLoading) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F4F1] flex">
      <AdminSidebar active="/admin/invitations" />

      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        <div className="bg-white border-b border-zinc-100 px-4 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
          <div>
            <h1 className="text-lg lg:text-xl font-extrabold text-[#1a0a0c]">Invitations</h1>
            <p className="text-xs text-zinc-400 mt-0.5 hidden sm:block">{invitations.length} total saved invitations</p>
          </div>
          <button onClick={load} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-[#722F37] to-[#9B3E47] text-white rounded-xl text-xs font-bold hover:brightness-110 transition-all disabled:opacity-60 shadow-sm">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{loading ? "Loading..." : "Refresh"}</span>
          </button>
        </div>

        <div className="p-4 lg:p-8">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />{error}
              <button onClick={() => setError("")} className="ml-auto"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Search */}
          <div className="relative max-w-md mb-6">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, venue, ID or template..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-[#722F37]/40 shadow-sm" />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1">
                <X className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-[#722F37] animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-zinc-100">
              <Mail className="w-12 h-12 mx-auto text-zinc-200 mb-3" />
              <p className="text-zinc-400 font-medium">{search ? "No invitations match your search." : "No invitations yet."}</p>
              <p className="text-zinc-300 text-sm mt-1">Invitations are created when users save via the editor.</p>
            </div>
          ) : (
            <>
              {/* ── DESKTOP: scrollable table (md+) ── */}
              <div className="hidden md:block">
                <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-x-auto mb-4">
                  <table className="w-full min-w-[640px]">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50">
                        {["Couple", "Venue & Date", "Template", "Created", "Actions"].map(h => (
                          <th key={h} className={`px-5 py-3.5 text-xs font-bold text-zinc-400 uppercase tracking-wider ${h === "Actions" ? "text-right" : "text-left"}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50">
                      {paginated.map(inv => {
                        const date = inv.createdAt ? new Date(inv.createdAt) : null;
                        return (
                          <tr key={inv.id} className="hover:bg-zinc-50/50 transition-colors">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 bg-gradient-to-br from-[#722F37]/10 to-[#D4AF37]/10 rounded-full flex items-center justify-center flex-shrink-0">
                                  <Heart className="w-3.5 h-3.5 text-[#722F37]" />
                                </div>
                                <div>
                                  <p className="font-bold text-sm text-[#1a0a0c]">
                                    {inv.metadata?.brideName || "?"} & {inv.metadata?.groomName || "?"}
                                  </p>
                                  <p className="font-mono text-[10px] text-zinc-300">{inv.id.slice(0, 10)}...</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <p className="text-sm text-zinc-700 font-medium">{inv.metadata?.venue || "—"}</p>
                              {inv.metadata?.weddingDate && (
                                <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                                  <Calendar className="w-3 h-3" />
                                  {new Date(inv.metadata.weddingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <span className="text-xs font-mono text-zinc-400 bg-zinc-50 px-2 py-1 rounded-lg">
                                {(inv.templateId || "—").slice(0, 20)}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              {date ? (
                                <div>
                                  <p className="text-xs font-semibold text-zinc-600">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                                  <p className="text-[10px] text-zinc-400">{date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                                </div>
                              ) : <span className="text-zinc-300 text-xs">—</span>}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-1">
                                <button onClick={() => setPreview(inv)} title="Preview"
                                  className="p-2 text-violet-500 hover:bg-violet-50 rounded-lg transition-colors">
                                  <Eye className="w-4 h-4" />
                                </button>
                                <a href={`https://wishmeinvites.com/card/${inv.id}`} target="_blank" rel="noopener noreferrer"
                                  title="Open card" className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                                <button onClick={() => copyLink(inv)} title="Copy link"
                                  className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors">
                                  {copied === inv.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                </button>
                                <button onClick={() => setDeleteTarget(inv)} title="Delete"
                                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ── MOBILE: card list (< md) ── */}
              <div className="md:hidden flex flex-col gap-3 mb-4">
                {paginated.map(inv => {
                  const date = inv.createdAt ? new Date(inv.createdAt) : null;
                  return (
                    <div key={inv.id} className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4">
                      {/* Header row */}
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-[#722F37]/10 to-[#D4AF37]/10 rounded-full flex items-center justify-center flex-shrink-0">
                          <Heart className="w-4 h-4 text-[#722F37]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-[#1a0a0c] truncate">
                            {inv.metadata?.brideName || "?"} & {inv.metadata?.groomName || "?"}
                          </p>
                          <p className="font-mono text-[9px] text-zinc-300 truncate">{inv.id}</p>
                        </div>
                      </div>

                      {/* Info rows */}
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="bg-zinc-50 rounded-xl p-2.5">
                          <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5">Venue</p>
                          <p className="text-xs text-zinc-700 font-medium truncate">{inv.metadata?.venue || "—"}</p>
                        </div>
                        <div className="bg-zinc-50 rounded-xl p-2.5">
                          <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5">Date</p>
                          <p className="text-xs text-zinc-700 font-medium">
                            {inv.metadata?.weddingDate
                              ? new Date(inv.metadata.weddingDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
                              : "—"}
                          </p>
                        </div>
                        <div className="bg-zinc-50 rounded-xl p-2.5 col-span-2">
                          <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5">Template</p>
                          <p className="text-xs font-mono text-zinc-500 truncate">{inv.templateId || "—"}</p>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="grid grid-cols-4 gap-2">
                        <button onClick={() => setPreview(inv)}
                          className="flex flex-col items-center gap-1 py-2.5 bg-violet-50 text-violet-600 rounded-xl text-[10px] font-bold transition-colors hover:bg-violet-100">
                          <Eye className="w-4 h-4" />
                          View
                        </button>
                        <a href={`https://wishmeinvites.com/card/${inv.id}`} target="_blank" rel="noopener noreferrer"
                          className="flex flex-col items-center gap-1 py-2.5 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-bold transition-colors hover:bg-blue-100">
                          <ExternalLink className="w-4 h-4" />
                          Open
                        </a>
                        <button onClick={() => copyLink(inv)}
                          className="flex flex-col items-center gap-1 py-2.5 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-bold transition-colors hover:bg-emerald-100">
                          {copied === inv.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {copied === inv.id ? "Copied!" : "Copy"}
                        </button>
                        <button onClick={() => setDeleteTarget(inv)}
                          className="flex flex-col items-center gap-1 py-2.5 bg-red-50 text-red-500 rounded-xl text-[10px] font-bold transition-colors hover:bg-red-100">
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <p className="text-xs text-zinc-400">Showing {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, filtered.length)} of {filtered.length}</p>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
                      className="p-2 rounded-lg border border-zinc-200 disabled:opacity-40 hover:bg-zinc-50 transition-colors">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-bold text-zinc-600">{page} / {totalPages}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}
                      className="p-2 rounded-lg border border-zinc-200 disabled:opacity-40 hover:bg-zinc-50 transition-colors">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}>
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-6">
              <h2 className="font-heading text-xl font-bold text-[#1a0a0c] flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#722F37]" />
                {preview.metadata?.brideName || "?"} & {preview.metadata?.groomName || "?"}
              </h2>
              <button onClick={() => setPreview(null)} className="p-1.5 hover:bg-zinc-100 rounded-full">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <div className="space-y-3 mb-6">
              {[
                { icon: <MapPin className="w-4 h-4" />, label: "Venue", value: preview.metadata?.venue },
                { icon: <MapPin className="w-4 h-4" />, label: "Address", value: preview.metadata?.venueAddress },
                { icon: <Calendar className="w-4 h-4" />, label: "Date", value: preview.metadata?.weddingDate },
                { icon: <Heart className="w-4 h-4" />, label: "Template", value: preview.templateId },
                { icon: <Mail className="w-4 h-4" />, label: "Invitation ID", value: preview.id },
              ].filter(r => r.value).map(r => (
                <div key={r.label} className="flex items-start gap-3 p-3 bg-zinc-50 rounded-xl">
                  <span className="text-zinc-400 mt-0.5 flex-shrink-0">{r.icon}</span>
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">{r.label}</p>
                    <p className="text-sm text-zinc-700 font-medium break-all">{r.value}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <a href={`https://wishmeinvites.com/card/${preview.id}`} target="_blank" rel="noopener noreferrer"
                className="flex-1 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl font-bold text-sm text-center flex items-center justify-center gap-2">
                <ExternalLink className="w-4 h-4" />Open Card
              </a>
              <button onClick={() => { setPreview(null); setDeleteTarget(preview); }}
                className="px-5 py-3 border border-red-200 text-red-500 rounded-xl font-bold text-sm hover:bg-red-50 transition-all">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl p-8">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="font-bold text-lg text-center text-[#1a0a0c] mb-2">Delete Invitation?</h3>
            <p className="text-zinc-500 text-sm text-center mb-6">
              This will permanently delete the invitation for{" "}
              <strong>{deleteTarget.metadata?.brideName} & {deleteTarget.metadata?.groomName}</strong>.
              The public card link will stop working.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)}
                className="flex-1 py-3 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 py-3 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 disabled:opacity-60 flex items-center justify-center gap-2">
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
