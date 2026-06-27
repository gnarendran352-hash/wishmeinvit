"use client";

import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import Link from "next/link";

import { motion, AnimatePresence } from "framer-motion";
import {
  Upload, Users, MessageSquare, Send, Check, X, Trash2,
  ArrowLeft, Heart, Eye, Copy, ExternalLink, Search,
  ChevronRight, Edit3, Phone, AlertTriangle, Loader2,
  FileSpreadsheet, Plus, Download, Link2, ClipboardPaste,
  CheckCircle, XCircle, Clock, Zap, RefreshCw, Info,
} from "lucide-react";
import { getInvitationFromFirebase } from "@/lib/firestore";
import type { FirestoreInvitation } from "@/lib/firestore";
import { parseCSV, formatMessage, generateWhatsAppLink, generateSampleCSV } from "@/lib/whatsapp";
import { DEFAULT_MESSAGE_TEMPLATE } from "@/lib/types";
import type { Guest, MessageTemplate } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";
import { trackEvent } from "@/lib/adminFirestore";


/* ── helpers ── */
function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (!cleaned.startsWith("+") && cleaned.length === 10) return "+91" + cleaned;
  return cleaned;
}

function parsePhoneBlob(text: string): Guest[] {
  const lines = text.split(/[\n,;]+/).map(l => l.trim()).filter(Boolean);
  const seen = new Set<string>();
  return lines.reduce<Guest[]>((acc, line, i) => {
    const phone = normalizePhone(line);
    if (phone.length >= 10 && !seen.has(phone)) {
      seen.add(phone);
      acc.push({ id: uuidv4(), name: "Guest " + (i + 1), phone, status: "pending" });
    }
    return acc;
  }, []);
}

const STEPS = [
  { num: 1, label: "Import Guests",    icon: <Users className="w-4 h-4" /> },
  { num: 2, label: "Preview & Edit",   icon: <Eye className="w-4 h-4" /> },
  { num: 3, label: "Compose Message",  icon: <MessageSquare className="w-4 h-4" /> },
  { num: 4, label: "Send Invitations", icon: <Send className="w-4 h-4" /> },
];

/* ════════════════════════════════════════════════
   SHARE PAGE — 4-Step WhatsApp Campaign Wizard
════════════════════════════════════════════════ */
export default function SharePage() {
  /* Read invitation ID from URL bar directly — avoids Next.js static export
     hydration bug where useParams() returns "demo" instead of the real ID
     when served via Firebase rewrite rule (/share/** → /share/demo.html). */
  const [invitationId, setInvitationId] = useState<string>("demo");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const parts = window.location.pathname.split("/").filter(Boolean);
    /* URL is /share/{id} → parts = ["share", "{id}"] */
    setInvitationId(parts[parts.length - 1] || "demo");
  }, []);

  const [invitation, setInvitation] = useState<FirestoreInvitation | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [step,       setStep]       = useState(1);

  /* guests */
  const [guests,      setGuests]     = useState<Guest[]>([]);
  const [searchQuery, setSearch]     = useState("");
  const [editingId,   setEditingId]  = useState<string | null>(null);
  const [editName,    setEditName]   = useState("");
  const [editPhone,   setEditPhone]  = useState("");

  /* import tabs */
  type ITab = "csv" | "manual" | "paste";
  const [iTab,       setITab]       = useState<ITab>("csv");
  const [manualName, setMName]      = useState("");
  const [manualPhone,setMPhone]     = useState("");
  const [manualRel,  setMRel]       = useState("");
  const [manualErr,  setMErr]       = useState("");
  const [pasteText,  setPaste]      = useState("");
  const [pasteCount, setPasteCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  /* message */
  const [template, setTemplate] = useState<MessageTemplate>(DEFAULT_MESSAGE_TEMPLATE);
  const [linkCopied, setLinkCopied] = useState(false);

  /* send */
  const [sendProgress, setSendProgress] = useState(0);
  const [isSending,    setIsSending]    = useState(false);

  /* ── load invitation ── */
  useEffect(() => {
    if (!invitationId || invitationId === "demo") { setLoading(false); return; }
    getInvitationFromFirebase(invitationId)
      .then(inv => { if (inv) setInvitation(inv); })
      .finally(() => setLoading(false));
  }, [invitationId]);

  const invUrl = useMemo(() => {
    if (invitation?.invitationUrl) return invitation.invitationUrl;
    if (typeof window !== "undefined") return window.location.origin + "/card/" + invitationId;
    return "https://wishmeinvites.com/card/" + invitationId;
  }, [invitation, invitationId]);

  const meta   = invitation?.metadata;
  const bName  = meta?.brideName || "Bride";
  const gName  = meta?.groomName || "Groom";

  /* ── stats ── */
  const stats = useMemo(() => ({
    total:   guests.length,
    valid:   guests.filter(g => g.phone.length >= 10).length,
    sent:    guests.filter(g => g.status === "sent").length,
    pending: guests.filter(g => g.status === "pending").length,
    failed:  guests.filter(g => g.status === "failed").length,
  }), [guests]);

  const filtered = useMemo(() =>
    searchQuery
      ? guests.filter(g =>
          g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          g.phone.includes(searchQuery))
      : guests
  , [guests, searchQuery]);

  /* ── merge helpers ── */
  const mergeGuests = useCallback((newG: Guest[]) => {
    setGuests(prev => {
      const phones = new Set(prev.map(g => g.phone));
      return [...prev, ...newG.filter(g => !phones.has(g.phone))];
    });
  }, []);

  /* ── CSV ── */
  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = parseCSV(e.target?.result as string);
        mergeGuests(parsed);
        if (parsed.length > 0) setStep(2);
      } catch (err) {
        alert(err instanceof Error ? err.message : "Failed to parse file.");
      }
    };
    reader.readAsText(file);
  };

  /* ── manual ── */
  const addManual = () => {
    setMErr("");
    const phone = normalizePhone(manualPhone.trim());
    if (!manualName.trim()) { setMErr("Name is required."); return; }
    if (phone.length < 10)  { setMErr("Enter a valid phone number."); return; }
    if (guests.some(g => g.phone === phone)) { setMErr("This number is already added."); return; }
    mergeGuests([{ id: uuidv4(), name: manualName.trim(), phone, relationship: manualRel.trim() || undefined, status: "pending" }]);
    setMName(""); setMPhone(""); setMRel("");
  };

  /* ── paste ── */
  const handlePaste = (text: string) => {
    setPaste(text);
    setPasteCount(parsePhoneBlob(text).length);
  };
  const confirmPaste = () => {
    const parsed = parsePhoneBlob(pasteText);
    mergeGuests(parsed);
    setPaste(""); setPasteCount(0);
    if (parsed.length > 0) setStep(2);
  };

  /* ── inline edit ── */
  const startEdit = (g: Guest) => { setEditingId(g.id); setEditName(g.name); setEditPhone(g.phone); };
  const saveEdit  = () => {
    setGuests(prev => prev.map(g =>
      g.id === editingId ? { ...g, name: editName, phone: normalizePhone(editPhone) } : g
    ));
    setEditingId(null);
  };

  /* ── send one ── */
  const sendOne = (guest: Guest) => {
    const msg  = formatMessage(template, guest, invUrl, bName, gName);
    const link = generateWhatsAppLink(guest.phone, msg);
    window.open(link, "_blank");
    setGuests(prev => prev.map(g =>
      g.id === guest.id ? { ...g, status: "sent", sentAt: new Date().toISOString() } : g
    ));
  };

  /* ── bulk send ── */
  const bulkSend = async () => {
    const pending = guests.filter(g => g.status === "pending");
    if (!pending.length) return;
    setIsSending(true); setSendProgress(0); setStep(4);
    // Track campaign open event
    trackEvent("campaign_open", { invitationId });
    for (let i = 0; i < pending.length; i++) {
      const g   = pending[i];
      const msg = formatMessage(template, g, invUrl, bName, gName);
      if (i < 3) window.open(generateWhatsAppLink(g.phone, msg), "_blank");
      // Track each WhatsApp click (fire-and-forget)
      trackEvent("whatsapp_click", { invitationId });
      setGuests(prev => prev.map(x =>
        x.id === g.id ? { ...x, status: "sent", sentAt: new Date().toISOString() } : x
      ));
      setSendProgress(Math.round(((i + 1) / pending.length) * 100));
      await new Promise(r => setTimeout(r, 700));
    }
    setIsSending(false);
  };


  /* ── copy link ── */
  const copyLink = () => {
    navigator.clipboard.writeText(invUrl).then(() => {
      setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2500);
    });
  };

  /* ── download sample ── */
  const downloadSample = () => {
    const blob = new Blob([generateSampleCSV()], { type: "text/csv" });
    const a    = Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob), download: "guest_list_sample.csv",
    });
    a.click();
  };

  /* ── message preview ── */
  const previewGuest = guests.find(g => g.status === "pending") ?? guests[0] ?? null;
  const msgPreview   = useMemo(() => {
    const g = previewGuest ?? { id: "", name: "Guest", phone: "", status: "pending" as const };
    return formatMessage(template, g, invUrl, bName, gName);
  }, [template, previewGuest, invUrl, bName, gName]);

  /* ══════════════════════════════════════
     RENDER
  ══════════════════════════════════════ */
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF0] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#722F37] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF0] flex flex-col font-sans">

      {/* ── HEADER ── */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#D4AF37]/15 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/templates" className="p-2 hover:bg-zinc-100 rounded-full text-zinc-500 hover:text-[#722F37] transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#722F37] fill-current" />
              <span className="font-heading text-xl font-extrabold text-[#722F37]">
                Wedding<span className="text-[#D4AF37]">Craft</span>
              </span>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            {meta && (
              <span className="text-sm font-bold text-zinc-600">
                {bName} &amp; {gName}
              </span>
            )}
            <Link href={"/card/" + invitationId} target="_blank"
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#722F37] border border-[#722F37]/20 rounded-lg hover:bg-[#722F37]/5 transition-all">
              <Eye className="w-3.5 h-3.5" /> View Card
            </Link>
          </div>
        </div>
      </header>

      {/* ── INVITATION HERO ── */}
      <div className="bg-gradient-to-r from-[#722F37] to-[#8B3A43] px-4 md:px-8 py-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs text-white/50 font-bold uppercase tracking-widest mb-1">WhatsApp Campaign</p>
          <h1 className="font-heading text-2xl md:text-3xl font-bold text-white">Send Wedding Invitations</h1>
          <p className="text-white/60 text-sm mt-1">
            {meta?.venue ? "Venue: " + meta.venue : "Personalized invitations via WhatsApp"}
          </p>
          {/* URL bar */}
          <div className="mt-4 flex items-center gap-3 p-3 bg-white/10 border border-white/15 rounded-xl max-w-lg">
            <Link2 className="w-4 h-4 text-white/50 flex-shrink-0" />
            <span className="text-white/70 text-xs font-mono truncate flex-1">{invUrl}</span>
            <button onClick={copyLink}
              className="text-xs font-bold text-[#D4AF37] hover:text-white transition-colors flex-shrink-0 flex items-center gap-1">
              {linkCopied ? <><Check className="w-3.5 h-3.5" />Copied</> : <><Copy className="w-3.5 h-3.5" />Copy</>}
            </button>
          </div>
        </div>
      </div>

      {/* ── STEP BAR ── */}
      <div className="bg-white border-b border-[#D4AF37]/10 px-4 md:px-8 py-4 overflow-x-auto">
        <div className="max-w-6xl mx-auto flex items-center gap-2 min-w-max">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.num}>
              <button
                onClick={() => step > s.num && setStep(s.num as 1|2|3|4)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  step === s.num
                    ? "bg-[#722F37] text-white shadow-sm"
                    : step > s.num
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-pointer hover:shadow-sm"
                      : "bg-zinc-100 text-zinc-400 cursor-default"
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                  step === s.num ? "bg-white/20" :
                  step > s.num  ? "bg-emerald-500 text-white" :
                                  "bg-zinc-300 text-zinc-500"}`}>
                  {step > s.num ? <Check className="w-3 h-3" /> : s.num}
                </span>
                {s.icon}
                {s.label}
              </button>
              {i < STEPS.length - 1 && <ChevronRight className="w-4 h-4 text-zinc-300 flex-shrink-0" />}
            </React.Fragment>
          ))}
          {stats.total > 0 && (
            <span className="ml-4 px-3 py-1.5 text-xs font-bold text-[#722F37] bg-[#722F37]/8 border border-[#722F37]/10 rounded-full">
              {stats.total} guests
            </span>
          )}
        </div>
      </div>

      {/* ── MAIN ── */}
      <main className="flex-1 max-w-6xl mx-auto px-4 md:px-8 py-8 w-full">
        <AnimatePresence mode="wait">

          {/* ╔═════════════════════ STEP 1: IMPORT ═════════════════════╗ */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Left: import methods */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm overflow-hidden">
                <div className="px-6 pt-6 pb-4 border-b border-zinc-100">
                  <h2 className="font-heading text-xl font-bold text-[#722F37] flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-[#B76E79]" /> Import Guest List
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1">Add guests via CSV, manually, or paste numbers</p>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-zinc-100">
                  {([
                    { id: "csv",    icon: <FileSpreadsheet className="w-3.5 h-3.5" />, label: "Upload CSV / Excel" },
                    { id: "manual", icon: <Plus className="w-3.5 h-3.5" />,            label: "Add Manually" },
                    { id: "paste",  icon: <ClipboardPaste className="w-3.5 h-3.5" />,  label: "Paste Numbers" },
                  ] as { id: ITab; icon: React.ReactNode; label: string }[]).map(tab => (
                    <button key={tab.id} onClick={() => setITab(tab.id)}
                      className={`flex items-center gap-1.5 px-4 py-3 text-xs font-bold whitespace-nowrap border-b-2 transition-all ${
                        iTab === tab.id
                          ? "border-[#722F37] text-[#722F37] bg-[#722F37]/3"
                          : "border-transparent text-zinc-400 hover:text-zinc-600"}`}>
                      {tab.icon}{tab.label}
                    </button>
                  ))}
                </div>

                <div className="p-6">
                  <AnimatePresence mode="wait">

                    {/* CSV */}
                    {iTab === "csv" && (
                      <motion.div key="csv" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <div
                          onDragOver={e => e.preventDefault()}
                          onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                          onClick={() => fileRef.current?.click()}
                          className="border-2 border-dashed border-zinc-200 hover:border-[#722F37]/40 rounded-2xl p-10 text-center cursor-pointer hover:bg-zinc-50/50 transition-all"
                        >
                          <Upload className="w-8 h-8 text-[#D4AF37] mx-auto mb-3" />
                          <p className="text-sm font-bold text-[#2C2C2C] mb-1">Drag &amp; drop your guest file</p>
                          <p className="text-xs text-zinc-400">CSV, XLSX, XLS supported</p>
                          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls"
                            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
                            className="hidden" />
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4">
                          <button onClick={downloadSample}
                            className="flex items-center justify-center gap-2 py-3 border border-zinc-200 hover:bg-zinc-50 rounded-xl text-xs font-bold text-zinc-600 transition-all">
                            <Download className="w-3.5 h-3.5" /> Download Sample CSV
                          </button>
                          <button onClick={() => fileRef.current?.click()}
                            className="flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-xs font-bold shadow-sm">
                            <FileSpreadsheet className="w-3.5 h-3.5" /> Choose File
                          </button>
                        </div>

                        <div className="mt-4 p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
                          <p className="font-bold mb-1 flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5" /> Required columns:
                          </p>
                          <code className="text-[11px]">Name, Phone</code>
                          <span className="text-blue-500"> (Relationship is optional)</span>
                        </div>
                      </motion.div>
                    )}

                    {/* Manual */}
                    {iTab === "manual" && (
                      <motion.div key="manual" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <div className="flex flex-col gap-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Full Name *</label>
                              <input value={manualName} onChange={e => setMName(e.target.value)}
                                onKeyDown={e => e.key === "Enter" && addManual()}
                                placeholder="e.g. Ravi Kumar"
                                className="w-full p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20" />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Phone *</label>
                              <input value={manualPhone} onChange={e => setMPhone(e.target.value)}
                                onKeyDown={e => e.key === "Enter" && addManual()}
                                placeholder="+91 98765 43210"
                                className="w-full p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20" />
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Relationship (optional)</label>
                            <input value={manualRel} onChange={e => setMRel(e.target.value)}
                              onKeyDown={e => e.key === "Enter" && addManual()}
                              placeholder="e.g. Uncle, Colleague, Friend"
                              className="w-full p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20" />
                          </div>
                          {manualErr && (
                            <div className="flex items-center gap-2 p-2.5 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 font-semibold">
                              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />{manualErr}
                            </div>
                          )}
                          <button onClick={addManual}
                            className="w-full py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm">
                            <Plus className="w-4 h-4" /> Add Guest
                          </button>
                        </div>
                        {guests.length > 0 && (
                          <p className="text-xs text-emerald-700 font-bold mt-3 text-center bg-emerald-50 py-2 rounded-lg border border-emerald-100">
                            {guests.length} guest{guests.length !== 1 ? "s" : ""} added
                          </p>
                        )}
                      </motion.div>
                    )}

                    {/* Paste */}
                    {iTab === "paste" && (
                      <motion.div key="paste" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                          Paste phone numbers (one per line, or comma separated)
                        </label>
                        <textarea value={pasteText} onChange={e => handlePaste(e.target.value)}
                          rows={6}
                          placeholder={"+91 98765 43210\n+91 87654 32109\n9876543210, 8765432109"}
                          className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 resize-none" />
                        {pasteCount > 0 && (
                          <div className="mt-2 p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 font-bold flex justify-between">
                            <span>{pasteCount} valid number{pasteCount !== 1 ? "s" : ""} detected</span>
                            <span className="text-emerald-600">10-digit numbers get +91 prefix</span>
                          </div>
                        )}
                        <div className="mt-2 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-800">
                          Guest names will be set to Guest 1, Guest 2, etc. You can edit them in the next step.
                        </div>
                        <button onClick={confirmPaste} disabled={pasteCount === 0}
                          className="mt-3 w-full py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold disabled:opacity-40 flex items-center justify-center gap-2 shadow-sm">
                          <ClipboardPaste className="w-4 h-4" />
                          Import {pasteCount > 0 ? pasteCount + " Numbers" : "Numbers"}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Right: tips + CTA */}
              <div className="flex flex-col gap-4">
                <div className="bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm p-6">
                  <h3 className="font-heading font-bold text-[#722F37] mb-4 flex items-center gap-2">
                    <Info className="w-4 h-4 text-[#D4AF37]" /> How it works
                  </h3>
                  <div className="flex flex-col gap-3">
                    {[
                      { n: "1", t: "Upload CSV or add guests manually" },
                      { n: "2", t: "Review and edit your guest list" },
                      { n: "3", t: "Customize your invitation message" },
                      { n: "4", t: "Send personalized WhatsApp invites" },
                    ].map(s => (
                      <div key={s.n} className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-[#722F37] text-white rounded-full text-[11px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">{s.n}</div>
                        <p className="text-sm text-zinc-600 font-medium">{s.t}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {guests.length > 0 && (
                  <div className="bg-emerald-50 rounded-3xl border border-emerald-100 p-6 text-center">
                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                    <p className="font-bold text-emerald-700 text-lg">{stats.total} Guests Ready</p>
                    <p className="text-xs text-emerald-600 mt-1 mb-4">{stats.valid} valid phone numbers</p>
                    <button onClick={() => setStep(2)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all">
                      Continue <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ╔═════════════════════ STEP 2: PREVIEW ═════════════════════╗ */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm overflow-hidden">
                {/* Table header */}
                <div className="px-6 py-5 border-b border-zinc-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-xl font-bold text-[#722F37] flex items-center gap-2">
                        <Users className="w-5 h-5 text-[#B76E79]" /> Guest List
                      </h2>
                      <div className="flex gap-3 mt-2">
                        <span className="text-xs font-bold px-2.5 py-1 bg-zinc-100 rounded-full text-zinc-500">{stats.total} Total</span>
                        <span className="text-xs font-bold px-2.5 py-1 bg-emerald-50 border border-emerald-100 rounded-full text-emerald-700">{stats.valid} Valid</span>
                        {stats.total - stats.valid > 0 && (
                          <span className="text-xs font-bold px-2.5 py-1 bg-rose-50 border border-rose-100 rounded-full text-rose-700">{stats.total - stats.valid} Invalid</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setStep(1)}
                        className="px-3 py-2 text-xs font-bold text-[#722F37] border border-[#722F37]/20 rounded-xl hover:bg-[#722F37]/5 transition-all flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" /> Add More
                      </button>
                      <button onClick={() => { setGuests([]); setStep(1); }}
                        className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all" title="Clear all">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Search */}
                  <div className="relative mt-4">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input value={searchQuery} onChange={e => setSearch(e.target.value)}
                      placeholder="Search by name or phone..."
                      className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37]/30" />
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-auto max-h-[480px]">
                  <table className="w-full text-sm border-collapse">
                    <thead className="sticky top-0 bg-zinc-50/95 backdrop-blur-sm z-10">
                      <tr className="border-b border-zinc-100">
                        {["#", "Name", "Phone", "Relationship", "Status", ""].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50">
                      {filtered.map((g, idx) => (
                        <tr key={g.id} className="hover:bg-zinc-50/60 transition-colors group">
                          <td className="px-4 py-3 text-[11px] text-zinc-400 font-mono">{idx + 1}</td>
                          <td className="px-4 py-3">
                            {editingId === g.id
                              ? <input value={editName} onChange={e => setEditName(e.target.value)}
                                  className="w-full p-1.5 border border-[#722F37]/30 rounded-lg text-xs focus:outline-none" autoFocus />
                              : <span className="font-bold text-[#2C2C2C]">{g.name}</span>}
                          </td>
                          <td className="px-4 py-3">
                            {editingId === g.id
                              ? <input value={editPhone} onChange={e => setEditPhone(e.target.value)}
                                  className="w-full p-1.5 border border-[#722F37]/30 rounded-lg text-xs font-mono focus:outline-none" />
                              : <span className="text-xs font-mono text-zinc-500">{g.phone}</span>}
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-400">{g.relationship || "—"}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full ${
                              g.status === "sent"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                : g.status === "failed"
                                  ? "bg-rose-50 text-rose-700 border border-rose-100"
                                  : "bg-amber-50 text-amber-600 border border-amber-100"}`}>
                              {g.status === "sent" ? <CheckCircle className="w-3 h-3" /> :
                               g.status === "failed" ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                              {g.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 justify-end">
                              {editingId === g.id ? (
                                <>
                                  <button onClick={saveEdit} className="px-2 py-1 bg-emerald-500 text-white rounded-lg text-[10px] font-bold">Save</button>
                                  <button onClick={() => setEditingId(null)} className="px-2 py-1 bg-zinc-200 text-zinc-600 rounded-lg text-[10px] font-bold">Cancel</button>
                                </>
                              ) : (
                                <>
                                  <button onClick={() => startEdit(g)}
                                    className="p-1.5 text-zinc-300 hover:text-[#722F37] hover:bg-[#722F37]/5 rounded-lg transition-all opacity-0 group-hover:opacity-100" title="Edit">
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={() => sendOne(g)}
                                    className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all" title="Send WhatsApp">
                                    <Send className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={() => setGuests(p => p.filter(x => x.id !== g.id))}
                                    className="p-1.5 text-zinc-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all opacity-0 group-hover:opacity-100" title="Remove">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filtered.length === 0 && (
                    <div className="text-center py-12 text-xs text-zinc-400 font-semibold">
                      No guests match your search.
                    </div>
                  )}
                </div>

                {/* Table footer */}
                <div className="px-6 py-4 border-t border-zinc-100 flex items-center justify-between">
                  <span className="text-xs text-zinc-400 font-medium">
                    {filtered.length} of {stats.total} shown
                  </span>
                  <button onClick={() => setStep(3)}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-md transition-all">
                    Compose Message <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ╔═════════════════════ STEP 3: MESSAGE ═════════════════════╗ */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Composer */}
              <div className="bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm p-6">
                <h2 className="font-heading text-xl font-bold text-[#722F37] mb-1 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[#B76E79]" /> Compose Message
                </h2>
                <p className="text-xs text-zinc-500 mb-4">Customize your WhatsApp invitation message</p>

                <textarea
                  value={template.body}
                  onChange={e => setTemplate({ ...template, body: e.target.value })}
                  rows={9}
                  className="w-full p-4 border border-zinc-200 rounded-2xl text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 transition-all font-mono"
                />

                {/* Variable chips */}
                <div className="mt-4">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2.5">
                    Click to insert variable:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { tag: "{{GuestName}}",    desc: "Guest name" },
                      { tag: "{{BrideName}}",    desc: "Bride name" },
                      { tag: "{{GroomName}}",    desc: "Groom name" },
                      { tag: "{{InvitationURL}}",desc: "Card link" },
                    ].map(v => (
                      <button key={v.tag}
                        onClick={() => setTemplate({ ...template, body: template.body + " " + v.tag })}
                        className="text-left p-2.5 rounded-xl hover:bg-[#722F37]/5 border border-zinc-100 hover:border-[#722F37]/20 transition-all">
                        <code className="text-[10px] text-[#722F37] font-mono font-bold block">{v.tag}</code>
                        <span className="text-[9px] text-zinc-400">{v.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button onClick={() => setTemplate(DEFAULT_MESSAGE_TEMPLATE)}
                  className="mt-3 flex items-center gap-1.5 text-xs text-zinc-400 hover:text-[#722F37] transition-colors font-semibold">
                  <RefreshCw className="w-3.5 h-3.5" /> Reset to default
                </button>
              </div>

              {/* Preview + CTA */}
              <div className="flex flex-col gap-4">
                {/* WhatsApp preview */}
                <div className="bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm p-6 flex-1">
                  <h3 className="font-heading font-bold text-base text-[#722F37] mb-1 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#B76E79]" /> Live Preview
                  </h3>
                  {previewGuest && (
                    <p className="text-[10px] text-zinc-400 font-bold mb-3">
                      For: <span className="text-[#722F37]">{previewGuest.name}</span>
                    </p>
                  )}

                  <div className="bg-[#E5DDD5] rounded-2xl p-4 border border-zinc-200">
                    <div className="flex items-center gap-2 mb-3 pb-3 border-b border-black/8">
                      <div className="w-8 h-8 rounded-full bg-[#722F37] flex items-center justify-center flex-shrink-0">
                        <Heart className="w-4 h-4 text-white fill-current" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-zinc-700">{bName} &amp; {gName}</p>
                        <p className="text-[9px] text-zinc-400">online</p>
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl rounded-tl-sm p-3.5 shadow-sm max-w-[90%]">
                      <p className="text-xs leading-relaxed text-zinc-700 whitespace-pre-wrap break-words">{msgPreview}</p>
                      <span className="text-[9px] text-zinc-400 block text-right mt-2">Now</span>
                    </div>
                  </div>
                </div>

                {/* CTA */}
                <div className="bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm p-6">
                  <button onClick={() => setStep(4)}
                    className="w-full py-4 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-2xl text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2.5">
                    <Zap className="w-5 h-5" />
                    Continue to Send
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <p className="text-[10px] text-zinc-400 text-center mt-3">
                    {stats.pending} guest{stats.pending !== 1 ? "s" : ""} will receive this message
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* ╔═════════════════════ STEP 4: SEND ═════════════════════╗ */}
          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Send panel */}
              <div className="bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm p-6 flex flex-col gap-5">
                <div>
                  <h2 className="font-heading text-xl font-bold text-[#722F37] flex items-center gap-2 mb-1">
                    <Send className="w-5 h-5 text-[#B76E79]" /> Send Invitations
                  </h2>
                  <p className="text-xs text-zinc-500">Open WhatsApp for each guest with a personalized message</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  {[
                    { label: "Total",   value: stats.total,   color: "text-zinc-700 bg-zinc-50 border-zinc-200" },
                    { label: "Sent",    value: stats.sent,    color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
                    { label: "Pending", value: stats.pending, color: "text-amber-700 bg-amber-50 border-amber-200" },
                  ].map(s => (
                    <div key={s.label} className={`${s.color} border rounded-2xl py-3`}>
                      <p className="font-heading text-2xl font-black">{s.value}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Progress */}
                {isSending && (
                  <div>
                    <div className="flex justify-between text-xs font-bold text-[#722F37] mb-1.5 px-0.5">
                      <span>Sending...</span><span>{sendProgress}%</span>
                    </div>
                    <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden">
                      <motion.div
                        className="h-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] rounded-full"
                        animate={{ width: sendProgress + "%" }}
                        transition={{ duration: 0.3 }}
                      />
                    </div>
                  </div>
                )}

                {/* Campaign complete */}
                {!isSending && stats.sent > 0 && stats.pending === 0 && (
                  <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                    <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                    <p className="font-bold text-emerald-700">Campaign Complete!</p>
                    <p className="text-xs text-emerald-600 mt-1">{stats.sent} invitations sent</p>
                  </div>
                )}

                {/* Bulk send button */}
                {stats.pending > 0 && !isSending && (
                  <button onClick={bulkSend}
                    className="w-full py-4 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-2xl text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2.5">
                    <Send className="w-4 h-4" />
                    Send to {stats.pending} Guest{stats.pending !== 1 ? "s" : ""}
                  </button>
                )}

                <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
                  <p className="font-bold mb-1 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" /> How sending works
                  </p>
                  <p>Each guest gets a personalized WhatsApp link. First 3 open automatically, the rest open on your device one at a time.</p>
                </div>
              </div>

              {/* Guest list with per-row send */}
              <div className="lg:col-span-2 bg-white rounded-3xl border border-[#D4AF37]/15 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
                  <h3 className="font-heading font-bold text-[#722F37] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#B76E79]" /> Guest Queue
                  </h3>
                  <div className="flex gap-2">
                    <span className="text-[10px] font-bold px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-full">{stats.pending} pending</span>
                    <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full">{stats.sent} sent</span>
                  </div>
                </div>

                <div className="overflow-auto max-h-[520px]">
                  <table className="w-full text-sm border-collapse">
                    <thead className="sticky top-0 bg-zinc-50/95 backdrop-blur-sm">
                      <tr className="border-b border-zinc-100">
                        {["Name", "Phone", "Status", "Action"].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50">
                      {guests.map(g => (
                        <tr key={g.id} className="hover:bg-zinc-50/60 transition-colors">
                          <td className="px-4 py-3 font-bold text-[#2C2C2C] text-sm">{g.name}</td>
                          <td className="px-4 py-3 text-xs font-mono text-zinc-500">{g.phone}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full ${
                              g.status === "sent"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                : g.status === "failed"
                                  ? "bg-rose-50 text-rose-700 border border-rose-100"
                                  : "bg-amber-50 text-amber-600 border border-amber-100"}`}>
                              {g.status === "sent" ? <CheckCircle className="w-3 h-3" /> :
                               g.status === "failed" ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                              {g.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button onClick={() => sendOne(g)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                g.status === "sent"
                                  ? "bg-zinc-100 text-zinc-400"
                                  : "bg-[#25D366] hover:bg-[#1da851] text-white shadow-sm"}`}>
                              <Phone className="w-3 h-3" />
                              {g.status === "sent" ? "Resend" : "Send"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
