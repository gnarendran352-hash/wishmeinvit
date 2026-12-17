"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Sparkles, Eye, ArrowRight, Heart, X, Loader2, RefreshCw, Crown } from "lucide-react";
import { TEMPLATES } from "@/lib/templates";
import { TEMPLATE_CATEGORIES } from "@/lib/types";
import type { TemplateCategory } from "@/lib/types";
import { getPublishedTemplates } from "@/lib/adminFirestore";
import type { FirestoreTemplate } from "@/lib/adminTypes";
import StaticCanvasPreview from "@/components/StaticCanvasPreview";
/* ── Unified template shape for rendering ── */
interface DisplayTemplate {
  id: string;
  name: string;
  category: string;
  tags: string[];
  isPremium: boolean;
  price: number;
  currency: string;
  fromFirestore: boolean;
  fromSupabase: boolean;
  thumbnailBase64?: string;
  previewUrl?: string;
}

/* Convert local template to display shape */
function localToDisplay(t: typeof TEMPLATES[0]): DisplayTemplate {
  return {
    id: t.id, name: t.name, category: t.category,
    tags: t.tags ?? [], isPremium: (t as any).isPremium ?? t.tags?.includes("premium") ?? false, price: (t as any).price ?? 199, currency: (t as any).currency ?? "INR",
    fromFirestore: false, fromSupabase: false,
    thumbnailBase64: t.thumbnail || undefined,
    previewUrl: t.thumbnail || undefined,
  };
}

/* Convert Firestore template to display shape */
function firestoreToDisplay(t: FirestoreTemplate): DisplayTemplate {
  return {
    id: t.id!, name: t.name, category: t.category,
    tags: t.tags ?? [], isPremium: t.isPremium, price: t.price, currency: t.currency,
    fromFirestore: true, fromSupabase: false, thumbnailBase64: t.thumbnailBase64,
  };
}

export default function TemplatesPage() {
  const [searchQuery,       setSearchQuery]       = useState("");
  const [selectedCategory, setSelectedCategory]   = useState<TemplateCategory | "all">("all");
  const [previewId,        setPreviewId]          = useState<string | null>(null);
  const [templates,        setTemplates]          = useState<DisplayTemplate[]>([]);
  const [loadingFS,        setLoadingFS]          = useState(true);
  const [purchasedIds,     setPurchasedIds]       = useState<Set<string>>(new Set());

  /* ── Load purchased template IDs for the logged-in user ── */
  useEffect(() => {
    import("firebase/auth").then(({ getAuth }) => {
      import("@/lib/firebase").then(({ app: fbApp }) => {
        const user = getAuth(fbApp).currentUser;
        if (!user) return;
        import("firebase/firestore").then(({ getDoc, doc, collection, getDocs, query, where }) => {
          import("@/lib/firebase").then(({ db }) => {
            getDocs(query(collection(db, "purchases"), where("userId", "==", user.uid), where("paid", "==", true)))
              .then(snap => {
                const ids = new Set<string>(snap.docs.map(d => (d.data().templateId as string)).filter(Boolean));
                setPurchasedIds(ids);
              }).catch(() => {});
          });
        });
      });
    }).catch(() => {});
  }, []);

  /* ── Load from both Firebase Firestore AND Supabase ── */
  useEffect(() => {
    setLoadingFS(true);

    const firestoreLoad = getPublishedTemplates().catch(() => [] as FirestoreTemplate[]);
    const supabaseLoad  = import("@/lib/supabaseTemplates")
      .then(m => m.getPublishedSupabaseTemplates())
      .catch(() => [] as import("@/lib/supabaseTemplates").SupabaseTemplate[]);

    Promise.all([firestoreLoad, supabaseLoad])
      .then(([fsTemplates, sbTemplates]) => {
        const supabaseDisplays: DisplayTemplate[] = sbTemplates.map(t => ({
          id:            t.id,
          name:          t.name,
          category:      t.category,
          tags:          t.tags ?? [],
          isPremium:     (t as any).isPremium ?? false,
          price:         (t as any).price ?? 199,
          currency:      (t as any).currency ?? "INR",
          fromFirestore: false,
          fromSupabase:  true,
          previewUrl:    t.preview_url ?? undefined,
        }));

        // ALWAYS merge all sources:
        // 1. Supabase ZIP uploads (newest first — shows NEW badge)
        // 2. Firestore admin-created templates
        // 3. Local built-in templates as base layer
        const merged: DisplayTemplate[] = [
          ...supabaseDisplays,
          ...fsTemplates.map(firestoreToDisplay),
          ...TEMPLATES.map(localToDisplay),
        ];

        // Deduplicate by ID (in case same template appears in multiple sources)
        const seen = new Set<string>();
        const deduped = merged.filter(t => {
          if (seen.has(t.id)) return false;
          seen.add(t.id);
          return true;
        });

        setTemplates(deduped);
      })
      .finally(() => setLoadingFS(false));
  }, []);

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      const matchesCategory = selectedCategory === "all" || t.category === selectedCategory;
      const matchesSearch =
        !query ||
        t.name.toLowerCase().includes(query) ||
        (t.tags ?? []).some((tag) => tag.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [templates, selectedCategory, searchQuery]);

  const previewTemplate = useMemo(() =>
    templates.find((t) => t.id === previewId) || null,
  [templates, previewId]);

  useEffect(() => {
    if (!previewId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewId(null);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewId]);

  const categoryCount = useMemo(() => {
    const counts: Record<string, number> = { all: templates.length };
    TEMPLATE_CATEGORIES.forEach((cat) => {
      counts[cat.value] = templates.filter((t) => t.category === cat.value).length;
    });
    return counts;
  }, [templates]);

  return (
    <div className="min-h-screen overflow-x-hidden flex flex-col" style={{ background: "#fffaf8", fontFamily: "var(--font-body)", color: "#2b2b2b" }}>

      {/* ── NAVIGATION ── */}
      <header className="sticky top-0 z-50 bg-white shadow-[0_2px_15px_rgba(0,0,0,0.04)]">
        <div className="max-w-7xl mx-auto px-5 md:px-10 h-16 md:h-[70px] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group flex-shrink-0">
            <img src="/logo.png" alt="Wish Me Invites" className="h-20 md:h-24 w-auto object-contain" />
          </Link>
          <nav className="flex items-center gap-4 md:gap-8 text-sm font-semibold">
            <Link href="/" className="text-[#2b2b2b]/60 hover:text-[#ec4899] transition-colors hidden sm:block">Home</Link>
            <Link href="/templates" className="text-[#ec4899] border-b-2 border-[#ec4899] pb-0.5">Templates</Link>
          </nav>
        </div>
      </header>


      {/* ── HERO ── */}
      <section className="py-12 md:py-16 bg-gradient-to-b from-[#FFF0F3]/60 to-[#FFFDF0] text-center px-5">
        <div className="max-w-3xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#B76E79]/10 text-[#722F37] text-xs font-bold mb-5 tracking-wider uppercase border border-[#B76E79]/15">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              {loadingFS ? "Loading..." : `${templates.length} Designs Available`}
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4 text-[#722F37]">
              Find Your Perfect Template
            </h1>
            <p className="text-sm md:text-base text-[#2C2C2C]/60 max-w-xl mx-auto leading-relaxed">
              Every template is fully editable. Add names, dates, photos, venue QR codes. No login required.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── MAIN CONTENT ── */}
      <main className="max-w-7xl mx-auto px-5 md:px-10 py-8 flex-1 w-full">

        {/* Search & Categories */}
        <div className="flex flex-col gap-5 mb-10">
          <div className="relative max-w-md w-full">
            <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[#2C2C2C]/35 w-4 h-4" />
            <input
              type="search"
              aria-label="Search templates"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-10 py-3 bg-white border border-[#D4AF37]/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 shadow-sm text-sm transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-zinc-100 rounded-full"
              >
                <X aria-hidden="true" className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-5 px-5 scrollbar-none" role="group" aria-label="Filter templates by category">
            <button
              type="button"
              aria-pressed={selectedCategory === "all"}
              onClick={() => setSelectedCategory("all")}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
                selectedCategory === "all"
                  ? "bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white shadow-md"
                  : "bg-white border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 text-[#2C2C2C]/70"
              }`}
            >
              All ({categoryCount["all"] ?? 0})
            </button>
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                aria-pressed={selectedCategory === cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  selectedCategory === cat.value
                    ? "bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white shadow-md"
                    : "bg-white border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 text-[#2C2C2C]/70"
                }`}
              >
                <span aria-hidden="true">{cat.icon}</span>
                <span>{cat.label}</span>
                {(categoryCount[cat.value] ?? 0) > 0 && (
                  <span className={`text-[10px] ml-0.5 ${selectedCategory === cat.value ? "text-white/70" : "text-zinc-400"}`}>
                    ({categoryCount[cat.value]})
                  </span>
                )}
              </button>
            ))}
          </div>

          {!loadingFS && (
            <p role="status" aria-live="polite" className="text-xs font-medium text-[#2C2C2C]/50">
              Showing {filteredTemplates.length} of {templates.length} templates
            </p>
          )}
        </div>

        {/* Loading skeleton */}
        {loadingFS && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-[#D4AF37]/12 overflow-hidden animate-pulse">
                <div className="aspect-[9/16] bg-zinc-100" />
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-zinc-100 rounded w-2/3" />
                  <div className="h-3 bg-zinc-100 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Template Grid */}
        {!loadingFS && (
          <AnimatePresence mode="popLayout">
            {filteredTemplates.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="text-center py-20 bg-white rounded-3xl border border-[#D4AF37]/15">
                <Search className="w-12 h-12 text-[#2C2C2C]/20 mx-auto mb-4" />
                <h3 className="font-heading text-xl font-bold text-[#722F37] mb-2">No templates found</h3>
                <p className="text-zinc-400 text-sm mb-6">Try a different search or category.</p>
                <button type="button" onClick={() => { setSearchQuery(""); setSelectedCategory("all"); }}
                  className="px-6 py-2.5 bg-[#722F37]/10 text-[#722F37] rounded-full text-sm font-bold hover:bg-[#722F37]/20 transition-all">
                  Clear Filters
                </button>
              </motion.div>
            ) : (
              <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
                {filteredTemplates.map((template, index) => {
                  const categoryDetails = TEMPLATE_CATEGORIES.find((c) => c.value === template.category);
                  const isDark = template.name.toLowerCase().includes("dark") ||
                    template.name.toLowerCase().includes("midnight") ||
                    template.name.toLowerCase().includes("night");
                  let bgColor = isDark ? "#0d1b2a" : "#fffff8";
                  let accentColor = isDark ? "#D4AF37" : "#722F37";
                  let textColor = isDark ? "#D4AF37" : "#722F37";

                  let original: typeof TEMPLATES[0] | undefined;
                  if (!template.fromFirestore && !template.fromSupabase) {
                    original = TEMPLATES.find(t => t.id === template.id);
                    if (original?.canvasJSON?.objects) {
                      const bgObj = original.canvasJSON.objects.find((o: any) => o.name === "background");
                      if (bgObj?.fill && typeof bgObj.fill === "string") bgColor = bgObj.fill;

                      const borderObj = original.canvasJSON.objects.find((o: any) => o.name === "topBorder" || o.name === "innerFrame");
                      if (borderObj && (borderObj.stroke || borderObj.fill)) {
                        accentColor = (borderObj.stroke as string) || (borderObj.fill as string);
                      }

                      const textObj = original.canvasJSON.objects.find((o: any) => o.name === "names" || o.name === "invitationHeading");
                      if (textObj?.fill && typeof textObj.fill === "string") textColor = textObj.fill;
                    }
                  }

                  return (
                    <motion.div layout key={template.id}
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.04, 0.4), duration: 0.4 }}
                      className="group relative flex flex-col bg-white rounded-2xl border border-[#D4AF37]/15 shadow-sm hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1.5">

                      {/* Template preview */}
                      <div className="relative aspect-[9/16] overflow-hidden" style={{ backgroundColor: bgColor }}>
                        {(template.previewUrl || template.thumbnailBase64) ? (
                          <img
                            src={template.previewUrl || template.thumbnailBase64}
                            alt={template.name}
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : original?.canvasJSON ? (
                          <div className="absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-105 pointer-events-none">
                            <StaticCanvasPreview canvasJSON={original.canvasJSON} />
                          </div>
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
                            <div className="absolute inset-3 border rounded-xl pointer-events-none" style={{ borderColor: accentColor, opacity: 0.6 }} />
                            <p className="font-script text-3xl" style={{ color: textColor }}>Bride</p>
                            <p className="text-[9px] opacity-40" style={{ color: isDark ? "#fff" : textColor }}>&amp;</p>
                            <p className="font-script text-3xl" style={{ color: textColor }}>Groom</p>
                            <p className="text-[8px] tracking-widest mt-1 opacity-60 uppercase" style={{ color: isDark ? "#fff" : textColor }}>YOUR DATE</p>
                          </div>
                        )}

                        {/* Supabase / new badge */}
                        {template.fromSupabase && (
                          <div className="absolute top-2 right-2 z-20 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white text-[8px] font-bold px-2 py-0.5 rounded-full shadow">
                            NEW
                          </div>
                        )}

                        {/* Premium / Purchased badge — top-left */}
                        {template.isPremium && (
                          purchasedIds.has(template.id) ? (
                            <div className="absolute top-2 left-2 z-20 bg-emerald-500 text-white text-[8px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow">
                              ✓ Purchased
                            </div>
                          ) : (
                            <div className="absolute top-2 left-2 z-20 bg-gradient-to-r from-[#D4AF37] to-[#c9a227] text-white text-[8px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow">
                              ⭐ Premium
                            </div>
                          )
                        )}

                        {/* Hover Overlay - desktop only */}
                        <div className="absolute inset-0 bg-[#1a0a0c]/50 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-2 z-20">
                          <button
                            type="button"
                            aria-label={`Preview ${template.name}`}
                            onClick={(e) => { e.preventDefault(); setPreviewId(template.id); }}
                            className="p-2.5 bg-white/90 text-[#722F37] rounded-full shadow-lg hover:bg-white transition-all"
                          >
                            <Eye aria-hidden="true" className="w-4 h-4" />
                          </button>
                          <Link href={`/editor/${template.id}`}
                            className="px-4 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-full text-xs font-bold shadow-lg transition-all hover:brightness-110">
                            Customize
                          </Link>
                        </div>
                      </div>

                      {/* Template info + CTA */}
                      <div className="p-3 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] font-bold text-[#722F37]/70 uppercase tracking-widest">
                            {categoryDetails?.icon} {categoryDetails?.label || "Wedding"}
                          </span>
                          {template.isPremium ? (
                            purchasedIds.has(template.id) ? (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100">
                                ✓ Owned
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-100">
                                {template.currency} {template.price}
                              </span>
                            )
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100">
                              Free
                            </span>
                          )}
                        </div>
                        <h3 className="font-heading font-bold text-xs sm:text-sm text-[#2C2C2C] leading-tight line-clamp-1">
                          {template.name}
                        </h3>
                        {/* Always-visible CTA - works on mobile too */}
                        <Link href={`/editor/${template.id}`}
                          className={`w-full py-2 rounded-lg text-xs font-bold text-center transition-all shadow-sm flex items-center justify-center gap-1 ${
                            template.isPremium && !purchasedIds.has(template.id)
                              ? "bg-gradient-to-r from-[#D4AF37] to-[#B8952E] text-white hover:brightness-110"
                              : "bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white hover:brightness-110"
                          }`}>
                          {template.isPremium && !purchasedIds.has(template.id)
                            ? <><Crown className="w-3 h-3" />⭐ Unlock ₹{template.price}</>
                            : <>Customize <ArrowRight className="w-3 h-3" /></>
                          }
                        </Link>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Preview Dialog */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setPreviewId(null)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="template-preview-title"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row border border-[#D4AF37]/20"
              onClick={(e) => e.stopPropagation()}
            >

              {/* Preview card */}
              <div className={`flex-1 min-h-[380px] md:min-h-0 ${
                previewTemplate.name.toLowerCase().includes("dark") ||
                previewTemplate.name.toLowerCase().includes("midnight") ||
                previewTemplate.name.toLowerCase().includes("night")
                  ? "bg-[#0d1b2a] text-white"
                  : "bg-[#fffff8] text-[#2C2C2C]"
              } p-10 flex flex-col justify-between relative overflow-hidden`}>
                <div className="absolute inset-5 border border-[#D4AF37]/25 rounded-2xl pointer-events-none z-20" />
                {(previewTemplate.thumbnailBase64 || previewTemplate.previewUrl) ? (
                  <img src={previewTemplate.thumbnailBase64 || previewTemplate.previewUrl} alt={previewTemplate.name}
                    className="absolute inset-0 w-full h-full object-cover rounded-3xl" />
                ) : TEMPLATES.find(t => t.id === previewTemplate.id)?.canvasJSON ? (
                  <div className="absolute inset-0 w-full h-full rounded-3xl overflow-hidden pointer-events-none">
                    <StaticCanvasPreview canvasJSON={TEMPLATES.find(t => t.id === previewTemplate.id)?.canvasJSON} />
                  </div>
                ) : (
                  <>
                    <div className="text-center mt-4 z-10">
                      <span className="text-[10px] tracking-[0.25em] uppercase opacity-70 font-bold">Wedding Invitation</span>
                      <div className="w-12 h-px bg-[#D4AF37] mx-auto my-3 opacity-50" />
                    </div>
                    <div className="text-center my-auto z-10">
                      <span className="text-[9px] tracking-[0.2em] opacity-75 uppercase font-semibold">Together with families</span>
                      <h2 className="font-script text-5xl my-5 text-[#B76E79]">Sarah &amp; James</h2>
                      <span className="text-[10px] tracking-wider opacity-75 font-medium uppercase">Request the honor of your presence</span>
                      <div className="mt-6 space-y-1 text-sm opacity-80">
                        <p className="font-semibold">Saturday, December 25, 2025</p>
                        <p className="text-xs opacity-70">The Grand Palace Ballroom, Chennai</p>
                      </div>
                    </div>
                    <div className="text-center z-10">
                      <div className="w-12 h-px bg-[#D4AF37] mx-auto mb-3 opacity-40" />
                      <span className="text-[8px] tracking-[0.3em] uppercase opacity-50">RSVP by December 10th</span>
                    </div>
                  </>
                )}
              </div>

              {/* Sidebar */}
              <div className="w-full md:w-72 p-8 flex flex-col justify-between bg-white">
                <div>
                  <button
                    type="button"
                    aria-label="Close template preview"
                    onClick={() => setPreviewId(null)}
                    className="mb-6 p-2 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-colors"
                  >
                    <X aria-hidden="true" className="w-5 h-5" />
                  </button>
                  <div className="mb-2">
                    {previewTemplate.isPremium ? (
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                        ★ Premium — {previewTemplate.currency} {previewTemplate.price}
                      </span>
                    ) : (
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                        ✓ Free Template
                      </span>
                    )}
                  </div>
                  <h2 id="template-preview-title" className="font-heading text-2xl font-bold text-[#722F37] mt-3 mb-2">{previewTemplate.name}</h2>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-6">
                    Fully customizable — edit names, dates, venue, upload photos, add QR code and decorations.
                  </p>
                  <div className="flex flex-wrap gap-2 mb-6">
                    {(previewTemplate.tags ?? []).map((tag) => (
                      <span key={tag} className="text-[10px] px-2 py-1 bg-zinc-100 text-zinc-500 rounded-full font-semibold">#{tag}</span>
                    ))}
                  </div>
                </div>
                <Link href={`/editor/${previewTemplate.id}`}
                  className="w-full py-4 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-2xl font-bold text-center hover:brightness-110 hover:shadow-lg transition-all flex items-center justify-center gap-2">
                  Start Customizing
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
