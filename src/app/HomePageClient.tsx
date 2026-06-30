"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight, Heart, Menu, X, ChevronRight, ChevronLeft,
  ChevronDown, Crown, Download, MessageCircle, Shield,
  CheckCircle, Star, Search, ShoppingBag, Mail, Check,
  Sparkles, Wand2, Globe, Zap,
} from "lucide-react";
import { TEMPLATES } from "@/lib/templates";
import { getSiteConfig, DEFAULT_SITE_CONFIG } from "@/lib/firestore";
import type { SiteConfig } from "@/lib/types";
import { getHomepageSettings, HomepageSettings } from "@/lib/cmsService";

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */
const NAV_INVITATIONS = [
  "Wedding Invitation","Engagement Invitation","House Warming Invitation",
  "Baby Shower Invitation","Birth Announcement Invitation","Naming Ceremony Invitation",
  "Ear Piercing Invitation","Sastiaporthi Invitation","Birthday Invitation",
  "Half Saree Invitation","Arangetram Invitation",
];

const EXPLORE_CATEGORIES = [
  { label: "Wedding\nInvitation",     img: "/wishmeinvites/tamil-inviites-01.jpg" },
  { label: "House Warming\nInvitation", img: "/wishmeinvites/tamil-inviites-02.jpg" },
  { label: "Baby Shower\nInvitation",  img: "/wishmeinvites/tamil-inviites-03.jpg" },
  { label: "Ear Piercing\nInvitation", img: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=500&q=80" },
  { label: "Sastiaporthi\nInvitation", img: "/wishmeinvites/tamil-inviites-04.jpg" },
  { label: "Birthday\nInvitation",     img: "/wishmeinvites/tamil-inviites-01.jpg" },
  { label: "Engagement\nInvitation",   img: "/wishmeinvites/tamil-inviites-02.jpg" },
  { label: "Birth Announcement\nInvitation", img: "/wishmeinvites/tamil-inviites-03.jpg" },
  { label: "Naming Ceremony\nInvitation",    img: "/wishmeinvites/tamil-inviites-04.jpg" },
  { label: "Half Saree\nInvitation",   img: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=500&q=80" },
  { label: "Arangetram\nInvitation",   img: "/wishmeinvites/tamil-inviites-01.jpg" },
];

const STATS = [
  { icon: <Heart className="w-6 h-6" />, value: "50K+",  label: "Happy Couples" },
  { icon: <Star  className="w-6 h-6" />, value: "1000+", label: "Templates" },
  { icon: <Globe className="w-6 h-6" />, value: "10+",   label: "Languages" },
  { icon: <Download className="w-6 h-6" />, value: "1M+", label: "Downloads" },
  { icon: <Shield   className="w-6 h-6" />, value: "24/7", label: "Support" },
  { icon: <CheckCircle className="w-6 h-6" />, value: "100%", label: "Secure Payment" },
];

const WEBSITE_FEATURES = [
  { title: "Custom Domain",   sub: "(yourname.wishmeinvites.com)" },
  { title: "Photo Gallery",   sub: "Beautiful memories" },
  { title: "RSVP & Guest List", sub: "Easy guest management" },
  { title: "Event Schedule",  sub: "Keep everyone updated" },
];

const COMPARE_ROWS = [
  { feature: "Cost",                wishme: "Starting free",   print: "₹5,000–₹50,000", wa: "₹2,000–₹20,000" },
  { feature: "Edit after sending",  wishme: "✓ Instant",       print: "✗ Reprint",       wa: "✗ Reshoot" },
  { feature: "RSVP tracking",       wishme: "✓ Built-in",      print: "✗ Manual",        wa: "✗ Manual" },
  { feature: "Works on all phones", wishme: "✓ Yes",           print: "N/A",             wa: "✗ Often blurry" },
  { feature: "Multiple event pages",wishme: "✓ Unlimited",     print: "✗ No",            wa: "✗ No" },
  { feature: "Venue map built-in",  wishme: "✓ Yes",           print: "✗ No",            wa: "✗ No" },
];

const HOW_STEPS = [
  { num: "1", title: "Choose Template",    desc: "Pick your favorite invitation template",   icon: <Star className="w-6 h-6" /> },
  { num: "2", title: "Customize",          desc: "Add your details, photos & text",          icon: <Wand2 className="w-6 h-6" /> },
  { num: "3", title: "Preview & Share",    desc: "Preview and share with your loved ones",   icon: <MessageCircle className="w-6 h-6" /> },
  { num: "4", title: "Download",           desc: "Download and send instantly",              icon: <Download className="w-6 h-6" /> },
];

const FAQS = [
  { q: "How do I customize my digital invitation?",
    a: "Once you select a template, use our easy Canva-style editor to change text, fonts, colors, and upload your own photos. Preview all changes in real-time before downloading." },
  { q: "Can I send the invitations via WhatsApp?",
    a: "Yes! After downloading your invitation as a high-quality image, share it directly via WhatsApp, email, or any messaging platform. Our bulk WhatsApp feature lets you send to hundreds of guests from a CSV list." },
  { q: "Is RSVP tracking included?",
    a: "Absolutely. Every invitation gets a unique public link. Guests can view it on any device — no app needed. Analytics tracking shows views and engagement." },
  { q: "Do you support regional languages like Tamil or Telugu?",
    a: "Yes, we fully support multi-language text inputs. You can type or paste your invitation wording in Tamil, Telugu, Hindi, or any other language supported by your keyboard." },
];

  const FOOTER_LINKS = {
  "Quick Links":     ["Home","About Us","How It Works","Pricing","FAQ"],
  "Invitations":     ["Wedding Invitations","Engagement Invitations","Reception Invitations","Save The Date","All Categories"],
  "Wedding Website": ["Features","Examples","RSVP Management","Pricing"],
  "Support":         ["Help Center","Contact Us","Terms & Conditions","Privacy Policy","Refund Policy"],
};

/* ─────────────────────────────────────────────
   CATEGORY FILTER PILLS
───────────────────────────────────────────── */
const FILTER_CATS = ["All","Wedding","Engagement","House Warming","Baby Shower","Birthday"];

/* ─────────────────────────────────────────────
   SHARED COMPONENTS
───────────────────────────────────────────── */
function ProductCard({ img, name, subtitle, price, templateId, isPremium, propertyId, canvasJson }: {
  img: string; name: string; subtitle: string; price: string; templateId?: string; isPremium?: boolean; propertyId?: string; canvasJson?: any;
}) {
  const [liked, setLiked] = useState(false);
  const [liveImg, setLiveImg] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasJson) return;
    
    // Lazy load fabric to generate thumbnail
    import("fabric").then((fabric) => {
      const c = new fabric.Canvas(document.createElement("canvas"), { width: 1500, height: 2100 });
      let parsed = canvasJson;
      if (typeof parsed === "string") {
        try { parsed = JSON.parse(parsed); } catch {}
      }
      
      // Handle crossOrigin for images
      if (parsed && Array.isArray(parsed.objects)) {
        parsed.objects.forEach((o: any) => {
          if (o.type === "image") o.crossOrigin = "anonymous";
        });
      }
      if (parsed && parsed.backgroundImage) {
        parsed.backgroundImage.crossOrigin = "anonymous";
      }

      c.loadFromJSON(parsed, () => {
        c.renderAll();
        try {
          const dataUrl = c.toDataURL({ format: "jpeg", quality: 0.8, multiplier: 0.25 });
          setLiveImg(dataUrl);
        } catch {
          // CORS fallback
          setLiveImg(null);
        }
        c.dispose();
      });
    });
  }, [canvasJson]);

  const href = templateId ? `/editor/${templateId}` : "/templates";
  return (
    <Link href={href} className="block group">
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <div className="relative overflow-hidden" style={{ paddingTop: "125%" }}>
          <img src={liveImg || img} alt={name}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <button
            onClick={(e) => { e.preventDefault(); setLiked(l => !l); }}
            className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform z-10">
            <Heart className={`w-4 h-4 ${liked ? "fill-[#ec4899] text-[#ec4899]" : "text-zinc-400"}`} />
          </button>
          {isPremium ? (
            <div className="absolute top-3 left-3 bg-gradient-to-r from-[#D4AF37] to-[#B8952E] text-white text-[9px] font-bold px-2 py-0.5 rounded-full z-10 flex items-center gap-0.5 shadow">
              ⭐ Premium
            </div>
          ) : (
            <div className="absolute top-3 left-3 bg-[#ec4899] text-white text-xs font-bold px-2.5 py-1 rounded-full z-10">
              {price}
            </div>
          )}
        </div>
        <div className="p-3">
          <h3 className="font-bold text-[#2b2b2b] text-sm leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-zinc-400 text-xs">{subtitle}</p>
            {propertyId && (
              <span className="text-[9px] font-bold text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                {propertyId}
              </span>
            )}
          </div>
          <div className="mt-2 flex md:hidden">
            <span className="text-[10px] text-[#ec4899] font-bold">Customize →</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────── */
import { SupabaseTemplate } from "@/lib/supabaseTemplates";

export default function HomePageClient({ templates = [] }: { templates?: any[] }) {

  const [mobileNavOpen, setMobileNavOpen]   = useState(false);
  const [invDropOpen,   setInvDropOpen]     = useState(false);
  const [eInvDropOpen,  setEInvDropOpen]    = useState(false);
  const [trendFilter,   setTrendFilter]     = useState("All");
  const [waFilter,      setWaFilter]        = useState("All");
  const [openFaq,       setOpenFaq]         = useState<number | null>(0);
  const [email,         setEmail]           = useState("");
  const [subscribed,    setSubscribed]      = useState(false);
  const [bannerVisible, setBannerVisible]   = useState(true);
  const [config,        setConfig]          = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [homepageConfig, setHomepageConfig] = useState<HomepageSettings | null>(null);

  useEffect(() => {
    getSiteConfig().then(setConfig).catch(() => {});
    getHomepageSettings().then(setHomepageConfig).catch(() => {});
  }, []);

  const categoriesRef = useRef<HTMLDivElement>(null);
  const recentRef     = useRef<HTMLDivElement>(null);

  // Auto-scroll carousels
  useEffect(() => {
    const refs = [categoriesRef, recentRef];
    const intervals = refs.map((ref) =>
      setInterval(() => {
        const el = ref.current;
        if (!el) return;
        const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 5;
        el.scrollBy({ left: atEnd ? -el.scrollWidth : 350, behavior: "smooth" });
      }, 3500)
    );
    return () => intervals.forEach(clearInterval);
  }, []);

  const showcaseTemplates = templates.length > 0 ? templates.slice(0, 4) : [];

  return (
    <div className="min-h-screen" style={{ background: "#fffaf8", fontFamily: "var(--font-body)", color: "#2b2b2b" }}>

      {/* ─── TOP PROMO BANNER ─── */}
      <AnimatePresence>
        {bannerVisible && (
          <motion.div initial={{ height: "auto" }} exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden">
            <div className="relative flex items-center justify-center gap-3 py-2.5 px-5 text-xs sm:text-sm font-medium text-white text-center"
              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
              <Sparkles className="w-4 h-4 flex-shrink-0" />
              <span>🎁 Special Offer: Get 20% OFF on Premium Templates | Use Code: <strong>WISH20</strong></span>
              <Link href="/templates"
                className="ml-2 bg-white text-[#ec4899] text-xs font-bold px-3 py-1 rounded-full hover:scale-105 transition-transform flex-shrink-0">
                Grab Offer
              </Link>
              <button onClick={() => setBannerVisible(false)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── NAVBAR ─── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-zinc-100 shadow-[0_2px_15px_rgba(0,0,0,0.06)] transition-shadow duration-200">
        <div className="max-w-7xl mx-auto px-5 md:px-10 flex items-center justify-between h-16 md:h-[70px]">

          {/* Logo */}
          <Link href="/" className="flex-shrink-0">
            <img src="/logo.png" alt="Wish Me Invites" className="h-20 md:h-24 w-auto object-contain" />
          </Link>


          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {/* Invitations dropdown */}
            <div className="relative group">
              <button className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-[#2b2b2b] hover:text-[#ec4899] transition-colors rounded-lg hover:bg-pink-50">
                Invitations <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-2xl shadow-xl border border-zinc-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 py-2">
                {NAV_INVITATIONS.map(item => (
                  <Link key={item} href="/templates"
                    className="block px-4 py-2 text-sm text-[#2b2b2b] hover:bg-pink-50 hover:text-[#ec4899] transition-colors">
                    {item}
                  </Link>
                ))}
              </div>
            </div>

            {/* E-invites dropdown removed to prevent duplication with CMS */}


            {/* Dynamic CMS Header Menu */}
            <Link href="/" className="px-3 py-2 text-sm font-medium text-[#2b2b2b] hover:text-[#ec4899] transition-colors rounded-lg hover:bg-pink-50">
              Home
            </Link>
            {config.headerMenu
              .filter(item => item.enabled && item.label && item.label.trim().length > 0)
              .sort((a, b) => a.order - b.order)
              .map(item => (
                <Link key={item.id} href={item.url} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                  className="px-3 py-2 text-sm font-medium text-[#2b2b2b] hover:text-[#ec4899] transition-colors rounded-lg hover:bg-pink-50">
                  {item.label}
                </Link>
              ))}
          </nav>

          {/* Right icons */}
          <div className="flex items-center gap-3">
            <Link href="/templates" className="hidden sm:flex p-2 text-[#2b2b2b] hover:text-[#ec4899] transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            <Link href="/templates" className="hidden sm:flex p-2 text-[#2b2b2b] hover:text-[#ec4899] transition-colors relative">
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 bg-[#ec4899] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">0</span>
            </Link>
            {/* Mobile hamburger */}
            <button onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="lg:hidden p-2 text-[#2b2b2b] hover:text-[#ec4899] hover:bg-pink-50 rounded-xl transition-colors">
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link href="/templates"
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-full transition-all hover:-translate-y-0.5 hover:shadow-lg"
              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
              className="lg:hidden overflow-hidden bg-white border-t border-zinc-100">
              <div className="px-5 py-4 flex flex-col gap-1 max-h-[70vh] overflow-y-auto">

                {/* Mobile Invitations dropdown */}
                <button onClick={() => setInvDropOpen(!invDropOpen)}
                  className="flex items-center justify-between w-full py-3 px-3 text-sm font-semibold text-[#2b2b2b] hover:text-[#ec4899] hover:bg-pink-50 rounded-xl">
                  Invitations <ChevronDown className={`w-4 h-4 transition-transform ${invDropOpen ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence>
                  {invDropOpen && (
                    <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden pl-4">
                      {NAV_INVITATIONS.slice(0, 5).map(item => (
                        <Link key={item} href="/templates" onClick={() => setMobileNavOpen(false)}
                          className="block py-2 px-3 text-sm text-[#2b2b2b] hover:text-[#ec4899]">
                          {item}
                        </Link>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Dynamic CMS Header Menu (Mobile) */}
                <Link href="/" onClick={() => setMobileNavOpen(false)} className="block px-4 py-3 text-lg font-bold text-[#2b2b2b] border-b border-zinc-50 hover:bg-pink-50 hover:text-[#ec4899] transition-colors">
                  Home
                </Link>
                {config.headerMenu
                  .filter(item => item.enabled && item.label && item.label.trim().length > 0)
                  .sort((a, b) => a.order - b.order)
                  .map(item => (
                    <Link key={item.id} href={item.url} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={() => setMobileNavOpen(false)}
                      className="flex items-center gap-2 py-3 px-3 text-sm font-semibold text-[#2b2b2b] hover:text-[#ec4899] hover:bg-pink-50 rounded-xl">
                      <span className="w-1.5 h-1.5 bg-[#ec4899] rounded-full" /> {item.label}
                    </Link>
                  ))}

                <Link href="/templates" onClick={() => setMobileNavOpen(false)}
                  className="mt-3 w-full py-3 text-center text-white font-bold rounded-xl"
                  style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
                  Browse All Templates
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ─── HERO ─── */}
      <section className="relative py-16 md:py-24 px-5 md:px-10 overflow-hidden"
        style={{ background: "radial-gradient(circle at top left,#fff,#fdfaf9 60%,#faebef 100%)" }}>
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle,#fce7f3 0%,transparent 70%)", transform: "translate(30%,-30%)" }} />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle,#fff7ed 0%,transparent 70%)", transform: "translate(-30%,30%)" }} />

        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left */}
            <div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-5"
                  style={{ background: "#fce7f3", color: "#ec4899" }}>
                  <Sparkles className="w-3.5 h-3.5" /> India's #1 Digital Invitation Platform
                </span>
                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold leading-tight mb-5 whitespace-pre-line"
                  style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b", letterSpacing: "-0.02em" }}>
                  {homepageConfig?.heroHeading?.trim() ? (
                    <>{homepageConfig.heroHeading}</>
                  ) : (
                    <>Create Beautiful<br />Invitations for Your<br /><span style={{ color: "#ec4899" }}>Special Moments</span></>
                  )}
                </h1>
                <p className="text-base text-zinc-500 mb-8 max-w-md leading-relaxed whitespace-pre-line">
                  {homepageConfig?.heroSubheading || "Digital Invitations, Wedding Websites, RSVP management & top wedding vendors - everything you need in one place."}
                </p>
                <div className="flex flex-wrap gap-3 mb-10">
                  <Link href={homepageConfig?.heroButtonUrl || "/templates"}
                    className="inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-full transition-all hover:-translate-y-0.5 hover:shadow-lg text-sm"
                    style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
                    {homepageConfig?.heroButtonText || "Explore Templates"} <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link href="/templates"
                    className="inline-flex items-center gap-2 px-6 py-3 font-semibold rounded-full border text-sm transition-all hover:bg-pink-50"
                    style={{ borderColor: "#ec4899", color: "#ec4899", background: "#fff" }}>
                    <Globe className="w-4 h-4" /> Create Wedding Website
                  </Link>
                </div>
                {/* Stat pills */}
                <div className="flex flex-wrap gap-3">
                  {[
                    { icon: <Crown className="w-4 h-4" style={{ color: "#ec4899" }} />, val: "1000+", sub: "Premium Templates" },
                    { icon: <Zap className="w-4 h-4" style={{ color: "#f97316" }} />, val: "Easy to", sub: "Customize" },
                    { icon: <Download className="w-4 h-4" style={{ color: "#10b981" }} />, val: "Instant", sub: "Download" },
                    { icon: <MessageCircle className="w-4 h-4" style={{ color: "#25D366" }} />, val: "Share on", sub: "WhatsApp" },
                  ].map(s => (
                    <div key={s.sub} className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border border-zinc-100 shadow-sm">
                      {s.icon}
                      <div>
                        <p className="text-xs font-black text-[#2b2b2b] leading-none">{s.val}</p>
                        <p className="text-[10px] text-zinc-400 leading-none mt-0.5">{s.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Right — invitation image mosaic */}
            <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
              className="relative flex items-center justify-center">
              <div className="relative w-full max-w-md">
                <img src="/wishmeinvites/tamil-inviites-03.jpg" alt="Wedding Invitation"
                  className="rounded-2xl shadow-2xl w-[55%] object-cover aspect-[4/5] ml-auto"
                  style={{ border: "4px solid white" }} />
                <img src="/wishmeinvites/tamil-inviites-04.jpg" alt="Wedding Invitation Floral"
                  className="rounded-2xl shadow-2xl w-[50%] object-cover aspect-[4/5] absolute -bottom-8 -left-4"
                  style={{ border: "4px solid white", zIndex: 10 }} />
                {/* Floating badges removed per design update */}
              </div>
            </motion.div>
          </div>

        </div>
      </section>

      {/* ─── EXPLORE CATEGORIES ─── */}
      <section className="py-12 px-5 md:px-10" style={{ background: "#fff5f8" }}>
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-extrabold mb-6" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
            Explore Categories
          </h2>
          <div className="relative">
            <div ref={categoriesRef}
              className="flex gap-4 overflow-x-auto pb-4 no-scrollbar"
              style={{ scrollbarWidth: "none", scrollBehavior: "smooth" }}>
              {EXPLORE_CATEGORIES.map((cat, i) => {
                const catKey = cat.label.split("\n")[0].trim();
                const propertyId = homepageConfig?.categoryTemplates?.[catKey];
                let bgImg = cat.img;
                if (propertyId) {
                  const matchedTpl = templates.find(t => t.propertyId?.toLowerCase() === propertyId.toLowerCase());
                  if (matchedTpl) {
                    bgImg = matchedTpl.preview_url || matchedTpl.thumbnail || matchedTpl.img || cat.img;
                  }
                }
                return (
                  <Link key={i} href={`/templates?category=${encodeURIComponent(cat.label.split("\n")[0].replace(" Invitation","").replace(" Ceremony","").replace(" Announcement","").trim())}`}
                    className="flex-shrink-0 w-[260px] md:w-[300px] group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 block">
                    <div className="relative" style={{ paddingTop: "70%" }}>
                      <img src={bgImg} alt={cat.label.replace("\n", " ")}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      <div className="absolute inset-0" style={{ background: "linear-gradient(to top,rgba(0,0,0,0.65) 0%,rgba(0,0,0,0.1) 60%,transparent 100%)" }} />
                      <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end justify-between">
                        <h3 className="text-white font-bold text-base leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
                          {cat.label.split("\n").map((line, j) => <span key={j} className="block">{line}</span>)}
                        </h3>
                        <span className="flex items-center gap-1 text-white text-xs font-semibold bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-[#ec4899] transition-colors">
                          Create Now <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <button onClick={() => categoriesRef.current?.scrollBy({ left: -400, behavior: "smooth" })}
              className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-pink-50 transition-colors z-10">
              <ChevronLeft className="w-5 h-5 text-zinc-500" />
            </button>
            <button onClick={() => categoriesRef.current?.scrollBy({ left: 400, behavior: "smooth" })}
              className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-pink-50 transition-colors z-10">
              <ChevronRight className="w-5 h-5 text-zinc-500" />
            </button>
          </div>
        </div>
      </section>

      {/* ─── RECENT DESIGNS ─── */}
      {homepageConfig?.recentSectionEnabled !== false && templates.length > 0 && (
      <section className="py-12 px-5 md:px-10" style={{ overflow: "hidden" }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#1e293b" }}>
              {homepageConfig?.recentSectionTitle || "Recent Designs"}
            </h2>
            <Link href="/templates" className="text-sm font-semibold flex items-center gap-1" style={{ color: "#0ea5e9" }}>
              See all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x" ref={recentRef}>
            {(() => {
              let displayTemplates = templates.map(t => ({
                id: t.id,
                name: t.name,
                category: t.category,
                created_at: t.created_at || t.createdAt,
                preview_url: t.preview_url || t.thumbnail,
                isPremium: t.isPremium,
                propertyId: t.propertyId,
              }));
              const validIds = homepageConfig?.popularTemplates?.filter(id => id && id.trim() !== "") || [];
              if (validIds.length > 0) {
                const ids = validIds.map(id => id.trim().toLowerCase());
                displayTemplates = displayTemplates.filter(t => t.propertyId && ids.includes(t.propertyId.toLowerCase()));
                // Sort to match the exact order entered in the admin panel
                displayTemplates.sort((a, b) => ids.indexOf(a.propertyId!.toLowerCase()) - ids.indexOf(b.propertyId!.toLowerCase()));
              } else {
                displayTemplates = displayTemplates.slice(0, 10);
              }
              return displayTemplates.map((item, i) => {
                  const isDark = item.name.toLowerCase().includes("dark") ||
                    item.name.toLowerCase().includes("midnight") ||
                    item.name.toLowerCase().includes("night");
                  let bgColor = isDark ? "#0d1b2a" : "#fffff8";
                  let accentColor = isDark ? "#D4AF37" : "#722F37";
                  let textColor = isDark ? "#D4AF37" : "#722F37";

                  return (
                    <div key={item.id || i} className="w-[160px] md:w-[220px] snap-start flex-shrink-0">
                      <div className="group relative flex flex-col bg-white rounded-2xl border border-[#D4AF37]/15 shadow-sm hover:shadow-2xl transition-all duration-300 overflow-hidden hover:-translate-y-1.5 h-full">

                        {/* Template preview */}
                        <div className="relative aspect-[9/16] overflow-hidden" style={{ backgroundColor: bgColor }}>
                          {item.preview_url ? (
                            <img
                              src={item.preview_url}
                              alt={item.name}
                              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
                              <div className="absolute inset-3 border rounded-xl pointer-events-none" style={{ borderColor: accentColor, opacity: 0.6 }} />
                              <p className="font-script text-3xl" style={{ color: textColor }}>Bride</p>
                              <p className="text-[9px] opacity-40" style={{ color: isDark ? "#fff" : textColor }}>&amp;</p>
                              <p className="font-script text-3xl" style={{ color: textColor }}>Groom</p>
                              <p className="text-[8px] tracking-widest mt-1 opacity-60 uppercase" style={{ color: isDark ? "#fff" : textColor }}>YOUR DATE</p>
                            </div>
                          )}

                          {/* Premium badge */}
                          {item.isPremium && (
                            <div className="absolute top-2 left-2 z-20 bg-gradient-to-r from-[#D4AF37] to-[#B8952E] text-white text-[8px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 shadow">
                              ⭐ Premium
                            </div>
                          )}

                          {/* Hover Overlay */}
                          <div className="absolute inset-0 bg-[#1a0a0c]/50 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-2 z-20">
                            <Link href={item.id ? `/editor/${item.id}` : "/templates"}
                              className="px-4 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-full text-xs font-bold shadow-lg transition-all hover:brightness-110">
                              Customize
                            </Link>
                          </div>
                        </div>

                        {/* Template info + CTA */}
                        <div className="p-3 flex flex-col gap-2 flex-grow">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-bold text-[#722F37]/70 uppercase tracking-widest">
                              {item.category || "Wedding"}
                            </span>
                            {item.isPremium ? (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-100">
                                INR 20
                              </span>
                            ) : (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100">
                                Free
                              </span>
                            )}
                          </div>
                          <h3 className="font-heading font-bold text-xs sm:text-sm text-[#2C2C2C] leading-tight line-clamp-1">
                            {item.name}
                          </h3>
                          {item.propertyId && (
                            <div className="flex">
                              <span className="text-[9px] font-bold text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                                {item.propertyId}
                              </span>
                            </div>
                          )}
                          <div className="mt-auto pt-2">
                            <Link href={item.id ? `/editor/${item.id}` : "/templates"}
                              className={`w-full py-2 rounded-lg text-xs font-bold text-center transition-all shadow-sm flex items-center justify-center gap-1 ${
                                item.isPremium
                                  ? "bg-gradient-to-r from-[#D4AF37] to-[#B8952E] text-white hover:brightness-110"
                                  : "bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white hover:brightness-110"
                              }`}>
                              {item.isPremium
                                ? <><Crown className="w-3 h-3" />⭐ Unlock ₹20</>
                                : <>Customize <ArrowRight className="w-3 h-3" /></>
                              }
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
              });
            })()}
          </div>
        </div>
      </section>
      )}


      <div className="flex flex-col">

      {/* ─── TRENDING TEMPLATES ─── */}
      <section className="py-12 px-5 md:px-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl md:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
              Trending Invitation Templates
            </h2>
            <Link href="/templates" className="hidden md:flex items-center gap-1 text-sm font-semibold" style={{ color: "#ec4899" }}>
              View All Templates <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {/* Filter pills */}
          <div className="flex gap-2 overflow-x-auto pb-3 mb-5 no-scrollbar" style={{ scrollbarWidth: "none" }}>
            {FILTER_CATS.map(cat => (
              <button key={cat} onClick={() => setTrendFilter(cat)}
                className="flex-shrink-0 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all"
                style={trendFilter === cat
                  ? { background: "#ec4899", color: "#fff", border: "1px solid #ec4899" }
                  : { background: "#fff", color: "#ec4899", border: "1px solid #ec4899" }}>
                {cat}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(() => {
                let sectionTpls: any[] = [];
                const validIds = homepageConfig?.trendingTemplates?.filter((id: any) => id && id.trim() !== "") || [];
                if (validIds.length > 0) {
                  const ids = validIds.map((id: any) => id.trim().toLowerCase());
                  sectionTpls = templates.filter(t => t.propertyId && ids.includes(t.propertyId.toLowerCase()));
                  sectionTpls.sort((a, b) => ids.indexOf(a.propertyId!.toLowerCase()) - ids.indexOf(b.propertyId!.toLowerCase()));
                } else {
                  sectionTpls = templates.filter(t => (trendFilter === "All" || (t.category && t.category.toLowerCase().includes(trendFilter.toLowerCase()))) && t.preview_url);
                  sectionTpls = sectionTpls.slice(0, homepageConfig?.trendingSectionLimit || 8);
                }
                return sectionTpls.map((tpl, i) => (
                <ProductCard key={tpl.id || i}
                  img={tpl.preview_url!}
                  name={tpl.name}
                  subtitle={tpl.category || "Invitation"}
                  price={tpl.isPremium ? "Premium" : "Free"}
                  templateId={tpl.id}
                  isPremium={tpl.isPremium}
                  propertyId={tpl.propertyId}
                  canvasJson={(tpl as any).canvas_data}
                />
              ))})()}
          </div>
          <div className="text-center mt-8 md:hidden">
            <Link href="/templates" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold"
              style={{ border: "1.5px solid #ec4899", color: "#ec4899" }}>
              View All Templates <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── TAMIL MARRIAGE SECTION (SEO) ─── */}
      <section className="py-12 px-5 md:px-10 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl md:text-4xl font-extrabold mb-3" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
              {homepageConfig?.tamilSectionHeading || "Tamil Marriage Invitation Card Online"}
            </h2>
            <p className="text-lg font-medium mb-3" style={{ color: "#ec4899" }}>
              {homepageConfig?.tamilSectionSubheading || "தமிழ் திருமண அழைப்பிதழ் | திருமண அழைப்பிதழ் தமிழில் | Thirumana Alaipithal"}
            </p>
            <p className="text-zinc-500 max-w-2xl leading-relaxed">
              {homepageConfig?.tamilSectionDescription || "Design your traditional Tamil wedding invitation in minutes. Free templates, Muhurtham & Nakshatra fields, bilingual editor, instant PDF & WhatsApp download."}
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(() => {
              let sectionTpls: any[] = [];
              const validIds = homepageConfig?.tamilTemplates?.filter((id: any) => id && id.trim() !== "") || [];
              if (validIds.length > 0) {
                const ids = validIds.map((id: any) => id.trim().toLowerCase());
                sectionTpls = templates.filter(t => t.propertyId && ids.includes(t.propertyId.toLowerCase()));
                sectionTpls.sort((a, b) => ids.indexOf(a.propertyId!.toLowerCase()) - ids.indexOf(b.propertyId!.toLowerCase()));
              } else {
                sectionTpls = templates.filter(t => ((t.category && t.category.toLowerCase().includes("tamil")) || (t.tags && t.tags.includes("tamil"))) && t.preview_url);
                sectionTpls = sectionTpls.slice(0, homepageConfig?.tamilSectionLimit || 4);
              }
              return sectionTpls.map((item: any, i: number) => (
              <ProductCard key={item.id || i}
                img={item.preview_url!}
                name={item.name}
                subtitle={item.category || "Wedding Invitation"}
                price={item.isPremium ? "Premium" : "Free"}
                templateId={item.id}
                isPremium={item.isPremium}
                canvasJson={item.canvas_data}
              />
            ))})()}
          </div>
          <div className="text-center mt-6">
            <Link href="/templates"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-all hover:bg-pink-50"
              style={{ border: "1.5px solid #ec4899", color: "#ec4899" }}>
              View All Tamil Templates
            </Link>
          </div>
        </div>
      </section>

      {/* ─── WHATSAPP INVITATION TEMPLATES ─── */}
      <section className="py-12 px-5 md:px-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl md:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
              {homepageConfig?.whatsappSectionTitle || "WhatsApp Invitation Templates"}
            </h2>
            <Link href="/templates" className="hidden md:flex items-center gap-1 text-sm font-semibold" style={{ color: "#ec4899" }}>
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {/* Filter */}
          <div className="flex gap-2 overflow-x-auto pb-3 mb-5 no-scrollbar" style={{ scrollbarWidth: "none" }}>
            {FILTER_CATS.map(cat => (
              <button key={cat} onClick={() => setWaFilter(cat)}
                className="flex-shrink-0 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all"
                style={waFilter === cat
                  ? { background: "#ec4899", color: "#fff", border: "1px solid #ec4899" }
                  : { background: "#fff", color: "#ec4899", border: "1px solid #ec4899" }}>
                {cat}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(() => {
              let sectionTpls: any[] = [];
              const validIds = homepageConfig?.whatsappTemplates?.filter((id: any) => id && id.trim() !== "") || [];
              if (validIds.length > 0) {
                const ids = validIds.map((id: any) => id.trim().toLowerCase());
                sectionTpls = templates.filter(t => t.propertyId && ids.includes(t.propertyId.toLowerCase()));
                sectionTpls.sort((a, b) => ids.indexOf(a.propertyId!.toLowerCase()) - ids.indexOf(b.propertyId!.toLowerCase()));
              } else {
                sectionTpls = templates.filter(t => (t.category && t.category.toLowerCase().includes("whatsapp")) || (t.tags && t.tags.includes("whatsapp")));
                sectionTpls = sectionTpls.filter(t => waFilter === "All" || (t.category && t.category.toLowerCase().includes(waFilter.toLowerCase())));
                sectionTpls = sectionTpls.slice(0, homepageConfig?.whatsappSectionLimit || 4);
              }
              
              if (sectionTpls.length === 0) {
                sectionTpls = [
                  { img: "/wishmeinvites/tamil-inviites-01.jpg", name: "Modern Minimalist", price: "₹499" },
                  { img: "/wishmeinvites/tamil-inviites-02.jpg", name: "Classic Vintage",   price: "₹399" },
                  { img: "/wishmeinvites/tamil-inviites-03.jpg", name: "Tropical Leaves",   price: "₹499" },
                  { img: "/wishmeinvites/tamil-inviites-04.jpg", name: "Golden Frame",      price: "₹599" },
                ] as any;
              }
              
              return sectionTpls.map((item: any, i: number) => (
              <ProductCard key={item.id || i}
                img={item.preview_url || item.img || `/wishmeinvites/tamil-inviites-0${(i % 4) + 1}.jpg`}
                name={item.name}
                subtitle={item.category || "WhatsApp Invite"}
                price={item.price || (item.isPremium ? "Premium" : "Free")}
                templateId={item.id}
                isPremium={item.isPremium}
                canvasJson={item.canvas_data}
              />
            ))})()}
          </div>
        </div>
      </section>

      {/* 🔹 WEDDING WEBSITE TEMPLATES 🔹 */}
      {homepageConfig?.weddingWebsiteSectionEnabled !== false && (
        <section className="py-12 px-5 md:px-10">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl md:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
                {homepageConfig?.weddingWebsiteSectionTitle || "Explore Wedding Website Templates"}
              </h2>
              <Link href="/templates" className="hidden md:flex items-center gap-1 text-sm font-semibold" style={{ color: "#ec4899" }}>
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(() => {
                let sectionTpls: any[] = [];
                const validIds = homepageConfig?.weddingWebsiteTemplates?.filter((id: any) => id && id.trim() !== "") || [];
                if (validIds.length > 0) {
                  const ids = validIds.map((id: any) => id.trim().toLowerCase());
                  sectionTpls = templates.filter(t => t.propertyId && ids.includes(t.propertyId.toLowerCase()));
                  sectionTpls.sort((a, b) => ids.indexOf(a.propertyId!.toLowerCase()) - ids.indexOf(b.propertyId!.toLowerCase()));
                } else {
                  sectionTpls = templates.filter(t => t.category && t.category.toLowerCase().includes("website"));
                  sectionTpls = sectionTpls.slice(0, homepageConfig?.weddingWebsiteSectionLimit || 4);
                }
                
                if (sectionTpls.length === 0) {
                  sectionTpls = [
                    { img: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?w=500&q=80", name: "Classic Elegance",  price: "₹1999" },
                    { img: "https://images.unsplash.com/photo-1511895426328-dc8714191300?w=500&q=80", name: "Royal Theme",       price: "₹1,499" },
                    { img: "/wishmeinvites/tamil-inviites-03.jpg",                                     name: "Floral Bliss",      price: "₹1999" },
                    { img: "/wishmeinvites/tamil-inviites-04.jpg",                                     name: "Minimalist Modern", price: "₹1799" },
                  ] as any;
                }
                
                return sectionTpls.map((item: any, i: number) => (
                  <ProductCard key={item.id || i}
                    img={item.preview_url || item.img || `/wishmeinvites/tamil-inviites-0${(i % 4) + 1}.jpg`}
                    name={item.name}
                    subtitle={item.category || "Wedding Website"}
                    price={item.price || (item.isPremium ? "Premium" : "Free")}
                    templateId={item.id}
                    isPremium={item.isPremium}
                    propertyId={item.propertyId}
                    canvasJson={item.canvas_data}
                  />
                ));
              })()}
            </div>
          </div>
        </section>
      )}

      </div>

      {/* ─── STATS BAR ─── */}
      <section className="py-12 px-5 md:px-10" style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {STATS.map((s, i) => (
              <div key={i} className="text-center text-white">
                <div className="flex justify-center mb-2 opacity-80">{s.icon}</div>
                <h4 className="text-2xl md:text-3xl font-black leading-none" style={{ fontFamily: "var(--font-heading)" }}>{s.value}</h4>
                <p className="text-white/70 text-xs mt-1 font-medium">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── WEDDING WEBSITE FEATURE ─── */}
      <section className="py-16 px-5 md:px-10 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-10 items-center">
            {/* Left text */}
            <div>
              <h2 className="text-2xl md:text-4xl font-extrabold mb-4" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
                Create Your Unique<br />Wedding Website
              </h2>
              <p className="text-zinc-500 mb-6 leading-relaxed">Share your love story, gallery, events &amp; more with your guests.</p>
              <Link href="/templates"
                className="inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-full text-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
                style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
                Create Now <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            {/* Center mockup */}
            <div className="relative flex justify-center">
              <img src="https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?w=700&q=80"
                alt="Website on Laptop"
                className="rounded-2xl shadow-2xl w-full max-w-sm"
                style={{ border: "6px solid #f8f9fa" }} />
              <img src="https://images.unsplash.com/photo-1511895426328-dc8714191300?w=200&q=80"
                alt="Mobile preview"
                className="absolute -bottom-6 -right-4 w-24 rounded-xl shadow-xl hidden md:block"
                style={{ border: "4px solid #333" }} />
            </div>
            {/* Feature list */}
            <div>
              <ul className="space-y-4">
                {WEBSITE_FEATURES.map((f, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5"
                      style={{ background: "#fce7f3" }}>
                      <Check className="w-4 h-4" style={{ color: "#ec4899" }} />
                    </div>
                    <div>
                      <h5 className="font-bold text-[#2b2b2b] text-sm">{f.title}</h5>
                      <p className="text-zinc-400 text-xs">{f.sub}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── COMPARISON TABLE ─── */}
      <section className="py-16 px-5 md:px-10" style={{ background: "#fffaf8" }}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-xs font-black tracking-widest uppercase mb-3" style={{ color: "#ec4899" }}>COMPARISON</p>
            <h2 className="text-3xl md:text-4xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
              Costs less. <span style={{ color: "#ec4899" }}>Does more.</span>
            </h2>
          </div>
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px]">
                <thead>
                  <tr>
                    <th className="py-4 px-5 text-left text-sm w-[35%]" />
                    <th className="py-4 px-4 text-center text-sm font-bold text-white w-[22%]"
                      style={{ background: "#ec4899" }}>
                      ✨ WishMe Invites
                    </th>
                    <th className="py-4 px-4 text-center text-sm font-medium text-zinc-500 w-[21.5%]">Printed Cards</th>
                    <th className="py-4 px-4 text-center text-sm font-medium text-zinc-500 w-[21.5%]">WhatsApp Video</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {COMPARE_ROWS.map((row, i) => (
                    <tr key={i} style={{ borderTop: "1px solid #f8f9fa" }}>
                      <td className="py-4 px-5 font-semibold text-[#2b2b2b]">{row.feature}</td>
                      <td className="py-4 px-4 text-center font-medium" style={{ background: "#fce7f3", color: "#ec4899" }}>
                        {row.wishme}
                      </td>
                      <td className="py-4 px-4 text-center text-zinc-400">{row.print}</td>
                      <td className="py-4 px-4 text-center text-zinc-400">{row.wa}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="py-16 px-5 md:px-10 bg-white">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-2xl md:text-4xl font-extrabold mb-2" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
            How It Works
          </h2>
          <div className="flex items-center justify-center gap-3 mb-10">
            <div className="w-12 h-px" style={{ background: "#ec4899", opacity: 0.4 }} />
            <div className="w-2.5 h-2.5 rotate-45 border-2" style={{ borderColor: "#ec4899" }} />
            <div className="w-12 h-px" style={{ background: "#ec4899", opacity: 0.4 }} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {HOW_STEPS.map((step, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-lg"
                  style={i === 0
                    ? { background: "linear-gradient(135deg,#ec4899,#f97316)", color: "#fff" }
                    : { background: "#fce7f3", color: "#ec4899" }}>
                  {i === 0 ? <span className="text-xl font-black text-white">1</span> : step.icon}
                </div>
                <h4 className="font-bold text-[#2b2b2b] mb-1" style={{ fontFamily: "var(--font-heading)" }}>{step.title}</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Link href="/templates"
              className="inline-flex items-center gap-2 px-8 py-3.5 text-white font-bold rounded-full text-sm transition-all hover:-translate-y-0.5 hover:shadow-xl"
              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
              Start Creating Free <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="py-16 px-5 md:px-10" style={{ background: "#fffaf8" }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div>
              <h2 className="text-2xl md:text-4xl font-extrabold mb-4" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
                Frequently Asked Questions
              </h2>
              <p className="text-zinc-500 mb-6 leading-relaxed">
                Everything you need to know about our digital invitations and wedding services. Can't find the answer? Chat with our friendly team.
              </p>
              <Link href="/templates"
                className="inline-flex items-center gap-2 px-6 py-3 text-white font-semibold rounded-full text-sm"
                style={{ background: "#ec4899" }}>
                Contact Support
              </Link>
            </div>
            <div className="space-y-3">
              {FAQS.map((faq, i) => (
                <div key={i} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between px-5 py-4 text-left font-bold text-sm text-[#2b2b2b] hover:text-[#ec4899] transition-colors">
                    {faq.q}
                    <ChevronDown className={`w-4 h-4 flex-shrink-0 ml-3 transition-transform ${openFaq === i ? "rotate-180 text-[#ec4899]" : "text-zinc-400"}`} />
                  </button>
                  <AnimatePresence>
                    {openFaq === i && (
                      <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                        className="overflow-hidden">
                        <div className="px-5 pb-4 text-sm text-zinc-500 leading-relaxed border-t border-zinc-50 pt-3">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── NEWSLETTER ─── */}
      <section className="py-16 px-5 md:px-10" style={{ background: "linear-gradient(135deg,#fce7f3,#fff7ed)" }}>
        <div className="max-w-xl mx-auto text-center">
          <Mail className="w-10 h-10 mx-auto mb-4" style={{ color: "#ec4899" }} />
          <h2 className="text-2xl md:text-3xl font-extrabold mb-3 whitespace-pre-line" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
            {homepageConfig?.newsletterHeading || "Subscribe to our newsletter"}
          </h2>
          <p className="text-zinc-500 mb-6 text-sm leading-relaxed whitespace-pre-line">
            {homepageConfig?.newsletterDescription || "Get special offers, wedding ideas, and exclusive templates straight to your inbox."}
          </p>
          {subscribed ? (
            <div className="flex items-center justify-center gap-2 py-4 text-emerald-600 font-semibold">
              <CheckCircle className="w-5 h-5" /> Thank you for subscribing!
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (email) setSubscribed(true); }}
              className="flex rounded-full overflow-hidden bg-white shadow-md border border-zinc-200">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email address" required
                className="flex-1 px-5 py-3.5 text-sm outline-none bg-transparent" />
              <button type="submit"
                className="px-6 py-3.5 text-white font-bold text-sm flex-shrink-0 transition-all hover:brightness-110"
                style={{ background: "linear-gradient(135deg,#ec4899,#f97316)", borderRadius: "0 50rem 50rem 0" }}>
                {homepageConfig?.newsletterButtonText || "Subscribe"}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="px-5 md:px-10 pt-14 pb-6" style={{ background: "#1a0a0c", color: "#ccc" }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 mb-10">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1 lg:col-span-1">
              <img src="/logo.png" alt="WishMe Invites" className="h-16 w-auto mb-4" />
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Everything you need for your perfect celebration. Digital Invitations, Wedding Websites, RSVP and more.
              </p>
              <div className="flex gap-3">
                {(config.socialLinks || []).filter(s => s.enabled).map(s => {
                  // Fallback mapping for typical icon names if s.icon is missing
                  let iconClass = s.icon ? s.icon.toLowerCase() : s.platform.toLowerCase();
                  if (iconClass === "facebook") iconClass = "facebook-f";
                  if (iconClass === "pinterest") iconClass = "pinterest-p";
                  return (
                    <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" title={s.platform}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all hover:scale-110"
                      style={{ background: "#ec4899", color: "#fff" }}>
                      <i className={`fa-brands fa-${iconClass}`} />
                    </a>
                  );
                })}
              </div>
            </div>
            {/* Links */}
            <div className="col-span-2 md:col-span-2 lg:col-span-4 flex flex-wrap gap-12">
              <div className="min-w-[120px]">
                <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Quick Links</h4>
                <ul className="space-y-2">
                  {FOOTER_LINKS["Quick Links"].map(link => (
                    <li key={link}>
                      <Link href={link === "Home" ? "/" : `/${link.toLowerCase().replace(/\s+/g, '-')}`} className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-[120px]">
                <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Invitations</h4>
                <ul className="space-y-2">
                  {FOOTER_LINKS["Invitations"].map(link => (
                    <li key={link}>
                      <Link href="/templates" className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-[120px]">
                <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Wedding Website</h4>
                <ul className="space-y-2">
                  {FOOTER_LINKS["Wedding Website"].map(link => (
                    <li key={link}>
                      <Link href="/wedding-website" className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-[120px]">
                <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Support</h4>
                <ul className="space-y-2">
                  {FOOTER_LINKS["Support"].map(link => (
                    <li key={link}>
                      <Link href={`/${link.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-')}`} className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* SEO tag cloud */}
          <div className="border-t pt-6 mb-6" style={{ borderColor: "rgba(255,255,255,0.05)", color: "#8a8a8a", fontSize: 13, lineHeight: 1.8 }}>
            <span className="font-semibold" style={{ color: "#b0b0b0" }}>Explore: </span>
            {["Digital Wedding Invites","Paperless RSVP Websites","Custom Wedding E-cards","Indian Wedding Invitation Templates",
              "Destination Wedding Websites","Animated Event Invitations","Save The Date E-cards","WhatsApp Wedding Invitations",
              "South Indian Marriage Invites","Online Invitation Maker","Bridal Shower E-invites","Tamil Marriage Invitation"].map((tag, i, arr) => (
              <React.Fragment key={tag}>
                <Link href="/templates" className="hover:text-[#ec4899] transition-colors">{tag}</Link>
                {i < arr.length - 1 && " · "}
              </React.Fragment>
            ))}
          </div>

          {/* Footer bottom */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-t pt-5" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            <p className="text-xs text-zinc-500">© 2026 WishMe Invites. All Rights Reserved.</p>
            <img src="/wishmeinvites/pay-icon.webp" alt="Payment Methods" className="h-8 object-contain" />
          </div>
        </div>
      </footer>

      {/* ─── CSS HELPERS ─── */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}

