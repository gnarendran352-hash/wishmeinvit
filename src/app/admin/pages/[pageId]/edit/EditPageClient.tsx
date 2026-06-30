"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";
const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });
import BlocksEditor from "./BlocksEditor";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { AdminSidebar } from "../../../AdminDashboard";
import {
  updatePage, publishPage, unpublishPage, duplicatePage,
  saveRevision, getRevisions, CmsPage, CmsPageRevision, CmsBlock,
} from "@/lib/cmsService";
import {
  Save, ArrowLeft, Loader2, Globe, EyeOff, Copy, Eye, Clock,
  ShieldAlert, CheckCircle, AlertTriangle, Settings, Search,
  Image, Code, Smartphone, Monitor, Tablet, RotateCcw, RotateCw,
  ChevronDown, ChevronRight, Layout, BarChart3, Lock, Share2,
  BookOpen, Layers, Zap, Link, RefreshCw, Calendar, User, Info,
} from "lucide-react";

type Tab = "content" | "seo" | "social" | "schema" | "settings" | "visibility" | "revisions" | "analytics" | "advanced";

const SCHEMA_TYPES = [
  "WebPage", "AboutPage", "ContactPage", "FAQPage",
  "Article", "BlogPosting", "Organization", "Product",
  "Event", "Service", "Person", "Review", "VideoObject",
  "BreadcrumbList", "ItemList", "WeddingInvitation",
];

const ROBOTS_OPTIONS = [
  "index, follow",
  "noindex, nofollow",
  "index, nofollow",
  "noindex, follow",
];

const SITEMAP_FREQ = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"];
const SITEMAP_PRIORITY = ["1.0", "0.9", "0.8", "0.7", "0.6", "0.5", "0.4", "0.3", "0.2", "0.1"];

function CharCounter({ value, max }: { value: string; max: number }) {
  const len = (value || "").length;
  const pct = len / max;
  const color = pct > 1 ? "text-red-600" : pct > 0.85 ? "text-amber-600" : "text-green-600";
  return (
    <span className={`text-xs font-medium ${color}`}>{len} / {max}</span>
  );
}

function SectionCard({ title, icon: Icon, children, defaultOpen = true }: { title: string; icon: any; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-6 py-4 hover:bg-zinc-50 transition-colors"
      >
        <Icon className="w-4 h-4 text-indigo-500" />
        <span className="font-bold text-zinc-900 text-sm">{title}</span>
        <ChevronDown className={`w-4 h-4 text-zinc-400 ml-auto transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="px-6 pb-6 space-y-4 border-t border-zinc-100 pt-4">{children}</div>}
    </div>
  );
}

function FormField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-zinc-700 mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-zinc-400 mt-1">{hint}</p>}
    </div>
  );
}

const inputCls = "w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors";
const textareaCls = "w-full px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors resize-none";

export default function EditPageClient() {
  const router = useRouter();
  const params = useParams();
  const pageId = params.pageId as string;
  const autosaveRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedRef = useRef<string>("");

  const [activeTab, setActiveTab] = useState<Tab>("content");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "unsaved" | "saving">("saved");
  const [revisions, setRevisions] = useState<CmsPageRevision[]>([]);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [showPreview, setShowPreview] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [form, setForm] = useState<Partial<CmsPage>>({
    title: "", internalName: "", slug: "", systemRoute: "", pageType: "custom",
    content: "", description: "", shortDescription: "",
    featuredImage: "", bannerImage: "", thumbnail: "",
    breadcrumbTitle: "", navigationLabel: "", pageOrder: 0,
    metaTitle: "", metaDescription: "", keywords: "", focusKeyword: "",
    secondaryKeywords: "", canonicalUrl: "", robots: "index, follow",
    xmlSitemapEnabled: true, sitemapPriority: "0.7", sitemapFrequency: "weekly",
    language: "en", region: "",
    ogTitle: "", ogDescription: "", ogImage: "",
    twitterTitle: "", twitterDescription: "", twitterImage: "", twitterCard: "summary_large_image",
    seoSchema: "", schemaType: "WebPage",
    status: "draft",
    showHeader: true, showFooter: true, showInSitemap: true, showInSearch: true,
    showInMenu: false, indexing: true, requireLogin: false, deviceRestriction: "all",
    customCss: "", customJs: "",
    gaId: "", gtmId: "", fbPixelId: "",
  });

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const update = (field: keyof CmsPage, val: any) => {
    setForm(prev => ({ ...prev, [field]: val }));
    setSaveStatus("unsaved");
  };

  const DEFAULT_TEMPLATES: Record<string, string> = {
    "about-us": "<h2>About WishMe Invites</h2><p>Welcome to WishMe Invites, your number one source for all things digital invitations. We're dedicated to giving you the very best of e-invites, with a focus on dependability, customer service, and uniqueness.</p><h3>Our Story</h3><p>Founded with a passion for celebrating life's special moments, WishMe Invites has come a long way from its beginnings. When we first started out, our passion for eco-friendly and easily shareable digital invitations drove us to do intense research so that WishMe Invites can offer you the most elegant templates.</p><p>We hope you enjoy our products as much as we enjoy offering them to you. If you have any questions or comments, please don't hesitate to contact us.</p>",
    "privacy-policy": "<h2>Privacy Policy</h2><p>At WishMe Invites, accessible from wishmeinvites.com, one of our main priorities is the privacy of our visitors. This Privacy Policy document contains types of information that is collected and recorded by us and how we use it.</p><h3>Information we collect</h3><p>The personal information that you are asked to provide, and the reasons why you are asked to provide it, will be made clear to you at the point we ask you to provide your personal information.</p><h3>How we use your information</h3><ul><li>Provide, operate, and maintain our website</li><li>Improve, personalize, and expand our website</li><li>Understand and analyze how you use our website</li><li>Develop new products, services, features, and functionality</li></ul>",
    "terms-and-conditions": "<h2>Terms & Conditions</h2><p>Welcome to WishMe Invites!</p><p>These terms and conditions outline the rules and regulations for the use of WishMe Invites's Website.</p><h3>License</h3><p>Unless otherwise stated, WishMe Invites and/or its licensors own the intellectual property rights for all material on WishMe Invites. All intellectual property rights are reserved.</p><h3>User Content</h3><p>In these Website Standard Terms and Conditions, 'Your Content' shall mean any audio, video text, images or other material you choose to display on this Website.</p>",
    "refund-policy": "<h2>Refund Policy</h2><p>Thank you for purchasing at WishMe Invites.</p><h3>Digital Products</h3><p>We issue refunds for digital products within 7 days of the original purchase of the product, provided the digital invitation was not downloaded or heavily customized. If you experience any issues receiving or downloading our products, please contact us.</p>",
    "contact-us": "<h2>Contact Us</h2><p>We're here to help! If you have any questions, concerns, or need assistance with your invitations, please reach out to us.</p><p><strong>Email:</strong> support@wishmeinvites.com</p><p><strong>Phone:</strong> +91 9876543210</p><p><strong>Address:</strong> Chennai, Tamil Nadu, India</p>",
    "faq": "<h2>Frequently Asked Questions</h2><h3>How do I edit my invitation?</h3><p>Once you select a template, you can use our built-in editor to change text, colors, and add your own photos.</p><h3>Can I download it as a PDF?</h3><p>Yes, all our templates support high-quality PDF downloads perfect for sharing on WhatsApp or email.</p>"
  };

  const handleInsertTemplate = () => {
    const defaultHtml = DEFAULT_TEMPLATES[form.slug || ""] || "<h2>" + (form.title || "Page Title") + "</h2><p>Start writing your content here...</p>";
    update("content", defaultHtml);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    update(e.target.name as keyof CmsPage, e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value);
  };

  const handleSlugGen = () => {
    if (!form.title) return;
    const slug = form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    update("slug", slug);
    if (!form.metaTitle) update("metaTitle", form.title);
  };

  const handleSave = useCallback(async (autoSave = false) => {
    if (!form.title || !form.slug) return;
    try {
      setIsSaving(true);
      setSaveStatus("saving");
      await updatePage(pageId, form);
      await saveRevision(pageId, form.content || "", form.blocks || [], "Admin", autoSave ? "Autosave" : "Manual save");
      lastSavedRef.current = JSON.stringify(form);
      setSaveStatus("saved");
      if (!autoSave) showToast("Page saved successfully!");
    } catch (err) {
      setSaveStatus("unsaved");
      if (!autoSave) showToast("Save failed", false);
    } finally {
      setIsSaving(false);
    }
  }, [pageId, form]);

  const handlePublishToggle = async () => {
    try {
      if (form.status === "published") {
        await unpublishPage(pageId);
        update("status", "draft");
        showToast("Page unpublished.");
      } else {
        await handleSave();
        await publishPage(pageId);
        update("status", "published");
        showToast("Page published!");
      }
    } catch { showToast("Action failed", false); }
  };

  const handleDuplicate = async () => {
    try {
      const newId = await duplicatePage(form as CmsPage);
      showToast("Page duplicated.");
      router.push("/admin/pages/" + newId + "/edit");
    } catch { showToast("Duplicate failed", false); }
  };

  const handleRestoreRevision = async (rev: CmsPageRevision) => {
    if (!confirm("Restore this revision? Unsaved changes will be lost.")) return;
    update("content", rev.content);
    update("blocks", rev.blocks || []);
    setActiveTab("content");
    showToast("Revision restored — save to apply.");
  };

  const loadRevisions = useCallback(async () => {
    try {
      const revs = await getRevisions(pageId);
      setRevisions(revs);
    } catch {}
  }, [pageId]);

  // Load page
  useEffect(() => {
    async function load() {
      try {
        const ref = doc(db, "pages", pageId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() as Partial<CmsPage>;
          setForm(prev => ({ ...prev, ...data }));
          lastSavedRef.current = JSON.stringify(data);
        } else {
          showToast("Page not found", false);
          router.push("/admin/pages");
        }
      } finally {
        setInitialLoading(false);
      }
    }
    load();
    loadRevisions();
  }, [pageId, router, loadRevisions]);

  // Autosave every 30s
  useEffect(() => {
    autosaveRef.current = setInterval(() => {
      if (saveStatus === "unsaved") handleSave(true);
    }, 30000);
    return () => { if (autosaveRef.current) clearInterval(autosaveRef.current); };
  }, [saveStatus, handleSave]);

  const generateSchemaJson = () => {
    const base: any = {
      "@context": "https://schema.org",
      "@type": form.schemaType || "WebPage",
      "name": form.metaTitle || form.title,
      "description": form.metaDescription,
      "url": "https://wishmeinvites.com/" + form.slug,
    };
    if (form.schemaType === "Organization") {
      base.logo = "https://wishmeinvites.com/logo.png";
      base.contactPoint = { "@type": "ContactPoint", contactType: "customer service" };
    }
    if (form.schemaType === "FAQPage") {
      base.mainEntity = [{ "@type": "Question", name: "Example question?", acceptedAnswer: { "@type": "Answer", text: "Example answer." } }];
    }
    update("seoSchema", JSON.stringify(base, null, 2));
  };

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: "content",   label: "Content",    icon: Layout },
    { id: "seo",       label: "SEO",        icon: Search },
    { id: "social",    label: "Social",     icon: Share2 },
    { id: "schema",    label: "Schema",     icon: Code },
    { id: "settings",  label: "Settings",   icon: Settings },
    { id: "visibility",label: "Visibility", icon: Eye },
    { id: "revisions", label: "Revisions",  icon: Clock },
    { id: "analytics", label: "Analytics",  icon: BarChart3 },
    { id: "advanced",  label: "Advanced",   icon: Zap },
  ];

  const isPublished = form.status === "published";

  if (initialLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      <AdminSidebar active="/admin/pages" />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg font-semibold text-sm flex items-center gap-2 ${toast.ok ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}>
          {toast.ok ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      <main className="flex-1 overflow-y-auto">
        {/* Top Header Bar */}
        <div className="sticky top-0 z-30 bg-white border-b border-zinc-200 px-6 py-3.5 flex items-center gap-4">
          <button
            onClick={() => router.push("/admin/pages")}
            className="p-2 bg-zinc-50 border border-zinc-200 rounded-xl hover:bg-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-zinc-600" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-black text-zinc-900 truncate">{form.title || "Untitled Page"}</h1>
              {form.isProtected && <span title="Protected system page"><ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" /></span>}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isPublished ? "bg-green-100 text-green-700" : "bg-zinc-100 text-zinc-600"}`}>
                {(form.status || "draft").toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs text-zinc-400 font-mono">/{form.slug}</span>
              <span className={`text-xs font-semibold ${saveStatus === "saved" ? "text-green-600" : saveStatus === "saving" ? "text-amber-500" : "text-zinc-400"}`}>
                {saveStatus === "saving" ? "Saving..." : saveStatus === "saved" ? "Saved" : "Unsaved Changes"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Device preview toggle */}
            <div className="hidden lg:flex border border-zinc-200 rounded-xl overflow-hidden">
              {(["desktop", "tablet", "mobile"] as const).map(d => (
                <button
                  key={d}
                  onClick={() => { setPreviewDevice(d); setShowPreview(true); }}
                  className={`p-2 transition-colors ${previewDevice === d && showPreview ? "bg-indigo-600 text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                  title={d}
                >
                  {d === "desktop" ? <Monitor className="w-3.5 h-3.5" /> : d === "tablet" ? <Tablet className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>

            <button
              onClick={handleDuplicate}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-100 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" /> Duplicate
            </button>

            {isPublished && (
              <a
                href={"/" + (form.slug === "/" ? "" : form.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-teal-50 border border-teal-200 rounded-xl text-xs font-bold text-teal-700 hover:bg-teal-100 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" /> View Live
              </a>
            )}

            <button
              onClick={() => handleSave()}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4 py-2 bg-zinc-100 border border-zinc-200 rounded-xl text-xs font-bold text-zinc-700 hover:bg-zinc-200 transition-colors disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Draft
            </button>

            <button
              onClick={handlePublishToggle}
              disabled={isSaving}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${isPublished ? "bg-orange-600 hover:bg-orange-700 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"}`}
            >
              {isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
              {isPublished ? "Unpublish" : "Publish"}
            </button>
          </div>
        </div>

        {/* Tab Nav */}
        <div className="bg-white border-b border-zinc-200 px-6 flex gap-0 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${activeTab === t.id ? "border-indigo-600 text-indigo-600" : "border-transparent text-zinc-500 hover:text-zinc-700"}`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Main Body */}
        <div className="p-6 max-w-5xl mx-auto space-y-5">

          {/* ─── TAB: CONTENT ─── */}
          {activeTab === "content" && (
            <>
              <SectionCard title="Basic Information" icon={Info}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Page Title *">
                    <input name="title" value={form.title || ""} onChange={handleChange} className={inputCls} placeholder="My Page Title" required />
                  </FormField>
                  <FormField label="Internal Name" hint="Only visible in admin">
                    <input name="internalName" value={form.internalName || ""} onChange={handleChange} className={inputCls} placeholder="Optional label for admin" />
                  </FormField>
                </div>

                <FormField label="URL Slug *">
                  <div className="flex gap-2">
                    <div className="flex-1 flex items-center px-4 bg-zinc-50 border border-zinc-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400">
                      <span className="text-zinc-400 text-sm">/</span>
                      <input
                        name="slug"
                        value={form.slug || ""}
                        onChange={handleChange}
                        readOnly={form.isProtected}
                        className="flex-1 bg-transparent border-none focus:outline-none py-2.5 px-1 text-sm text-zinc-900 font-mono"
                        placeholder="my-page-slug"
                      />
                    </div>
                    {!form.isProtected && (
                      <button type="button" onClick={handleSlugGen} className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold rounded-xl text-xs transition-colors">
                        Auto-Generate
                      </button>
                    )}
                  </div>
                  {form.isProtected && <p className="text-xs text-amber-600 mt-1">Protected system page — slug is locked.</p>}
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Page Type">
                    <div className="relative">
                      <select name="pageType" value={form.pageType || "custom"} onChange={handleChange} className={inputCls + " pr-8 appearance-none"}>
                        <option value="custom">Custom</option>
                        <option value="system">System</option>
                        <option value="legal">Legal</option>
                        <option value="landing">Landing Page</option>
                        <option value="marketing">Marketing</option>
                        <option value="blog">Blog</option>
                        <option value="invitation">Invitation</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                    </div>
                  </FormField>
                  <FormField label="Status">
                    <div className="relative">
                      <select name="status" value={form.status || "draft"} onChange={handleChange} className={inputCls + " pr-8 appearance-none"}>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="scheduled">Scheduled</option>
                        <option value="archived">Archived</option>
                        <option value="private">Private</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                    </div>
                  </FormField>
                </div>

                <FormField label="Short Description" hint="Used in page cards and listings">
                  <textarea name="shortDescription" value={form.shortDescription || ""} onChange={handleChange} rows={2} className={textareaCls} />
                </FormField>

                <FormField label="Description / Notes" hint="Internal notes or page description">
                  <textarea name="description" value={form.description || ""} onChange={handleChange} rows={3} className={textareaCls} />
                </FormField>
              </SectionCard>

              <SectionCard title="Page Content (Rich Text Editor)" icon={Layout}>
                {form.pageType === "system" && (
                  <div className="mb-4 p-4 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-sm flex gap-3 items-start">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-500" />
                    <div>
                      <strong>System Page Notice:</strong> This page's primary layout and content are managed by the application code. While you can add content here, it may not be displayed unless the specific system template supports it. To edit the main layout or features of this page (like the Homepage or Templates page), you must modify the codebase or use the specific Builder for that page.
                    </div>
                  </div>
                )}
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500">Full HTML / Rich Text content for this page. Use the block editor for visual pages.</span>
                  {(!form.content || form.content.trim() === "") && (
                    <button type="button" onClick={handleInsertTemplate} className="text-xs px-3 py-1 bg-indigo-50 text-indigo-600 font-semibold rounded-lg hover:bg-indigo-100 transition-colors">
                      Insert Default Template
                    </button>
                  )}
                </div>
                <div className="bg-white rounded-xl overflow-hidden border border-zinc-200 mb-6">
                  <ReactQuill 
                    theme="snow"
                    value={form.content || ""}
                    onChange={(val) => update("content", val)}
                    className="min-h-[200px]"
                    modules={{
                      toolbar: [
                        [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
                        ['bold', 'italic', 'underline', 'strike', 'blockquote'],
                        [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'indent': '-1'}, { 'indent': '+1' }],
                        ['link', 'image', 'video'],
                        ['clean'],
                        [{ 'color': [] }, { 'background': [] }],
                        [{ 'align': [] }]
                      ],
                    }}
                  />
                </div>

                <div className="mt-8 border-t border-zinc-200 pt-6">
                  <h3 className="text-sm font-bold text-zinc-900 mb-4 flex items-center gap-2">
                    <Layout className="w-4 h-4 text-indigo-500" />
                    Block Editor
                  </h3>
                  <BlocksEditor 
                    blocks={form.blocks || []}
                    onChange={(blocks: CmsBlock[]) => update("blocks", blocks)}
                  />
                </div>
              </SectionCard>

              <SectionCard title="Featured Media" icon={Image}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Featured Image URL">
                    <input name="featuredImage" value={form.featuredImage || ""} onChange={handleChange} className={inputCls} placeholder="https://..." />
                    {form.featuredImage && <img src={form.featuredImage} alt="Featured" className="mt-2 h-24 w-auto rounded-xl object-cover border border-zinc-200" />}
                  </FormField>
                  <FormField label="Banner Image URL">
                    <input name="bannerImage" value={form.bannerImage || ""} onChange={handleChange} className={inputCls} placeholder="https://..." />
                    {form.bannerImage && <img src={form.bannerImage} alt="Banner" className="mt-2 h-24 w-auto rounded-xl object-cover border border-zinc-200" />}
                  </FormField>
                  <FormField label="Thumbnail URL">
                    <input name="thumbnail" value={form.thumbnail || ""} onChange={handleChange} className={inputCls} placeholder="https://..." />
                  </FormField>
                </div>
              </SectionCard>

              <SectionCard title="Navigation & Menu" icon={Layers} defaultOpen={false}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Breadcrumb Title">
                    <input name="breadcrumbTitle" value={form.breadcrumbTitle || ""} onChange={handleChange} className={inputCls} />
                  </FormField>
                  <FormField label="Navigation Label">
                    <input name="navigationLabel" value={form.navigationLabel || ""} onChange={handleChange} className={inputCls} />
                  </FormField>
                  <FormField label="Page Order" hint="Lower = appears first in menus">
                    <input type="number" name="pageOrder" value={form.pageOrder || 0} onChange={handleChange} className={inputCls} />
                  </FormField>
                </div>
              </SectionCard>
            </>
          )}

          {/* ─── TAB: SEO ─── */}
          {activeTab === "seo" && (
            <>
              {/* Google Preview */}
              <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6">
                <h3 className="text-sm font-bold text-zinc-900 mb-3 flex items-center gap-2">
                  <Search className="w-4 h-4 text-indigo-500" /> Google Search Preview
                </h3>
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 max-w-xl">
                  <div className="text-xs text-zinc-400 mb-1">wishmeinvites.com › {form.slug}</div>
                  <div className="text-blue-700 text-base font-semibold truncate">{form.metaTitle || form.title || "Page Title"}</div>
                  <div className="text-zinc-600 text-sm mt-0.5 line-clamp-2">{form.metaDescription || "No meta description set."}</div>
                </div>
              </div>

              <SectionCard title="SEO Metadata" icon={Search}>
                <FormField label="Meta Title">
                  <input name="metaTitle" value={form.metaTitle || ""} onChange={handleChange} className={inputCls} placeholder="SEO title (50–60 chars recommended)" maxLength={80} />
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-zinc-400">Recommended: 50–60 characters</span>
                    <CharCounter value={form.metaTitle || ""} max={60} />
                  </div>
                </FormField>

                <FormField label="Meta Description">
                  <textarea name="metaDescription" value={form.metaDescription || ""} onChange={handleChange} rows={3} className={textareaCls} placeholder="Brief description shown in search results (120–160 chars)" maxLength={200} />
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-zinc-400">Recommended: 120–160 characters</span>
                    <CharCounter value={form.metaDescription || ""} max={160} />
                  </div>
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Focus Keyword" hint="Primary target keyword">
                    <input name="focusKeyword" value={form.focusKeyword || ""} onChange={handleChange} className={inputCls} placeholder="e.g. wedding invitations" />
                  </FormField>
                  <FormField label="Keywords" hint="Comma-separated">
                    <input name="keywords" value={form.keywords || ""} onChange={handleChange} className={inputCls} placeholder="wedding, invites, digital" />
                  </FormField>
                </div>

                <FormField label="Secondary Keywords">
                  <input name="secondaryKeywords" value={form.secondaryKeywords || ""} onChange={handleChange} className={inputCls} placeholder="Additional related keywords, comma-separated" />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Canonical URL">
                    <input name="canonicalUrl" value={form.canonicalUrl || ""} onChange={handleChange} className={inputCls} placeholder="https://wishmeinvites.com/page" />
                  </FormField>
                  <FormField label="Robots">
                    <div className="relative">
                      <select name="robots" value={form.robots || "index, follow"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                        {ROBOTS_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                    </div>
                  </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="Language">
                    <input name="language" value={form.language || "en"} onChange={handleChange} className={inputCls} placeholder="en" />
                  </FormField>
                  <FormField label="Region">
                    <input name="region" value={form.region || ""} onChange={handleChange} className={inputCls} placeholder="IN" />
                  </FormField>
                  <FormField label="Sitemap Priority">
                    <div className="relative">
                      <select name="sitemapPriority" value={form.sitemapPriority || "0.7"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                        {SITEMAP_PRIORITY.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                    </div>
                  </FormField>
                  <FormField label="Change Frequency">
                    <div className="relative">
                      <select name="sitemapFrequency" value={form.sitemapFrequency || "weekly"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                        {SITEMAP_FREQ.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                    </div>
                  </FormField>
                </div>

                <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-xl">
                  <input type="checkbox" id="xmlSitemapEnabled" checked={form.xmlSitemapEnabled !== false} onChange={e => update("xmlSitemapEnabled", e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                  <label htmlFor="xmlSitemapEnabled" className="text-sm font-medium text-zinc-700 cursor-pointer">Include in XML Sitemap</label>
                </div>
              </SectionCard>

              {/* SEO Health Checks */}
              <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6">
                <h3 className="text-sm font-bold text-zinc-900 mb-4">SEO Health Checks</h3>
                <div className="space-y-2">
                  {[
                    { label: "Meta Title set",         ok: !!form.metaTitle },
                    { label: "Meta Description set",   ok: !!form.metaDescription },
                    { label: "Focus Keyword set",      ok: !!form.focusKeyword },
                    { label: "Title 50-60 chars",      ok: (form.metaTitle || "").length >= 50 && (form.metaTitle || "").length <= 60 },
                    { label: "Description 120-160 ch", ok: (form.metaDescription || "").length >= 120 && (form.metaDescription || "").length <= 160 },
                    { label: "Canonical URL set",      ok: !!form.canonicalUrl },
                    { label: "Featured Image set",     ok: !!form.featuredImage },
                    { label: "OG Image set",           ok: !!form.ogImage },
                    { label: "JSON-LD Schema set",     ok: !!form.seoSchema },
                    { label: "In Sitemap",             ok: form.xmlSitemapEnabled !== false },
                  ].map(c => (
                    <div key={c.label} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm ${c.ok ? "bg-green-50" : "bg-zinc-50"}`}>
                      {c.ok ? <CheckCircle className="w-4 h-4 text-green-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
                      <span className={c.ok ? "text-green-700 font-medium" : "text-zinc-600"}>{c.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ─── TAB: SOCIAL ─── */}
          {activeTab === "social" && (
            <>
              <SectionCard title="Open Graph (Facebook, LinkedIn, WhatsApp)" icon={Share2}>
                <FormField label="OG Title">
                  <input name="ogTitle" value={form.ogTitle || ""} onChange={handleChange} className={inputCls} />
                  <div className="flex justify-end mt-1"><CharCounter value={form.ogTitle || ""} max={60} /></div>
                </FormField>
                <FormField label="OG Description">
                  <textarea name="ogDescription" value={form.ogDescription || ""} onChange={handleChange} rows={3} className={textareaCls} />
                  <div className="flex justify-end mt-1"><CharCounter value={form.ogDescription || ""} max={155} /></div>
                </FormField>
                <FormField label="OG Image URL" hint="Recommended: 1200×630px">
                  <input name="ogImage" value={form.ogImage || ""} onChange={handleChange} className={inputCls} placeholder="https://wishmeinvites.com/og-image.jpg" />
                  {form.ogImage && (
                    <div className="mt-3 bg-zinc-50 rounded-xl border border-zinc-200 p-4 max-w-sm">
                      <div className="text-xs text-zinc-400 mb-1">Facebook Preview</div>
                      <img src={form.ogImage} alt="OG" className="w-full h-32 object-cover rounded-lg mb-2" />
                      <div className="text-xs text-zinc-500 uppercase">wishmeinvites.com</div>
                      <div className="text-sm font-bold text-zinc-900">{form.ogTitle || form.metaTitle || form.title}</div>
                      <div className="text-xs text-zinc-500 line-clamp-2">{form.ogDescription || form.metaDescription}</div>
                    </div>
                  )}
                </FormField>
              </SectionCard>

              <SectionCard title="Twitter / X Card" icon={Share2} defaultOpen={false}>
                <FormField label="Twitter Card Type">
                  <div className="relative">
                    <select name="twitterCard" value={form.twitterCard || "summary_large_image"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                      <option value="summary">Summary</option>
                      <option value="summary_large_image">Summary Large Image</option>
                      <option value="app">App</option>
                      <option value="player">Player</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                  </div>
                </FormField>
                <FormField label="Twitter Title">
                  <input name="twitterTitle" value={form.twitterTitle || ""} onChange={handleChange} className={inputCls} />
                </FormField>
                <FormField label="Twitter Description">
                  <textarea name="twitterDescription" value={form.twitterDescription || ""} onChange={handleChange} rows={2} className={textareaCls} />
                </FormField>
                <FormField label="Twitter Image URL">
                  <input name="twitterImage" value={form.twitterImage || ""} onChange={handleChange} className={inputCls} placeholder="https://..." />
                </FormField>
              </SectionCard>
            </>
          )}

          {/* ─── TAB: SCHEMA ─── */}
          {activeTab === "schema" && (
            <SectionCard title="JSON-LD Structured Data" icon={Code}>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <FormField label="Schema Type">
                  <div className="relative">
                    <select name="schemaType" value={form.schemaType || "WebPage"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                      {SCHEMA_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                  </div>
                </FormField>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={generateSchemaJson}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition-colors"
                  >
                    Auto-Generate Schema
                  </button>
                </div>
              </div>
              <FormField label="JSON-LD (Paste or auto-generate above)" hint="Will be injected in <script type='application/ld+json'>">
                <textarea
                  name="seoSchema"
                  value={form.seoSchema || ""}
                  onChange={handleChange}
                  rows={16}
                  className={textareaCls + " font-mono text-xs"}
                  placeholder='{"@context":"https://schema.org","@type":"WebPage",...}'
                />
              </FormField>
              {form.seoSchema && (() => {
                try { JSON.parse(form.seoSchema); return <p className="text-xs text-green-600 font-semibold flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Valid JSON</p>; }
                catch { return <p className="text-xs text-red-600 font-semibold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Invalid JSON — fix before publishing</p>; }
              })()}
            </SectionCard>
          )}

          {/* ─── TAB: SETTINGS ─── */}
          {activeTab === "settings" && (
            <>
              <SectionCard title="Publishing & Scheduling" icon={Calendar}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Publish Date (Schedule)">
                    <input type="datetime-local" name="publishDate" onChange={handleChange} className={inputCls} />
                  </FormField>
                  <FormField label="Expire Date">
                    <input type="datetime-local" name="expireDate" onChange={handleChange} className={inputCls} />
                  </FormField>
                  <FormField label="Author">
                    <input name="author" value={form.author || ""} onChange={handleChange} className={inputCls} placeholder="Admin" />
                  </FormField>
                  <FormField label="Approver">
                    <input name="approver" value={form.approver || ""} onChange={handleChange} className={inputCls} />
                  </FormField>
                </div>
              </SectionCard>

              <SectionCard title="URL & Redirects" icon={Link} defaultOpen={false}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Redirect URL" hint="Leave empty to disable redirect">
                    <input name="redirectUrl" value={(form as any).redirectUrl || ""} onChange={handleChange} className={inputCls} placeholder="https://..." />
                  </FormField>
                  <FormField label="Redirect Type">
                    <div className="relative">
                      <select name="redirectType" value={(form as any).redirectType || "301"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                        <option value="301">301 – Permanent</option>
                        <option value="302">302 – Temporary</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                    </div>
                  </FormField>
                </div>
              </SectionCard>
            </>
          )}

          {/* ─── TAB: VISIBILITY ─── */}
          {activeTab === "visibility" && (
            <SectionCard title="Visibility & Indexing" icon={Eye}>
              {[
                { key: "showHeader",   label: "Show Site Header",       desc: "Display the global navigation header" },
                { key: "showFooter",   label: "Show Site Footer",       desc: "Display the global footer" },
                { key: "showInSitemap",label: "Include in Sitemap",     desc: "Add to XML sitemap for search engines" },
                { key: "showInSearch", label: "Show in Site Search",    desc: "Include in internal search results" },
                { key: "showInMenu",   label: "Show in Menu Manager",   desc: "Allow this page to appear in navigation menus" },
                { key: "indexing",     label: "Allow Search Engine Indexing", desc: "If disabled, sets noindex meta tag" },
                { key: "requireLogin", label: "Require Login",          desc: "Only authenticated users can view this page" },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between p-4 bg-zinc-50 rounded-xl">
                  <div>
                    <div className="text-sm font-semibold text-zinc-800">{item.label}</div>
                    <div className="text-xs text-zinc-500">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={(form as any)[item.key] !== false}
                    onChange={e => update(item.key as keyof CmsPage, e.target.checked)}
                    className="w-5 h-5 accent-indigo-600 cursor-pointer"
                  />
                </div>
              ))}

              <FormField label="Device Restriction" hint="Limit page visibility to a specific device type">
                <div className="relative">
                  <select name="deviceRestriction" value={form.deviceRestriction || "all"} onChange={handleChange} className={inputCls + " appearance-none pr-8"}>
                    <option value="all">All Devices</option>
                    <option value="desktop">Desktop Only</option>
                    <option value="mobile">Mobile Only</option>
                    <option value="tablet">Tablet Only</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
                </div>
              </FormField>
            </SectionCard>
          )}

          {/* ─── TAB: REVISIONS ─── */}
          {activeTab === "revisions" && (
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-500" />
                  <h3 className="font-bold text-zinc-900 text-sm">Revision History</h3>
                </div>
                <button onClick={loadRevisions} className="text-xs text-zinc-500 hover:text-zinc-700 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>
              {revisions.length === 0 ? (
                <div className="p-12 text-center text-zinc-400">
                  <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No revisions yet. Save the page to create your first revision.</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {revisions.map((rev, i) => (
                    <div key={rev.id} className="px-6 py-4 flex items-center gap-4 hover:bg-zinc-50 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-indigo-600">v{revisions.length - i}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-zinc-800">{rev.note || "Manual save"}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          By {rev.editorName || "Admin"} • {rev.savedAt?.toDate ? rev.savedAt.toDate().toLocaleString() : "Just now"}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRestoreRevision(rev)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── TAB: ANALYTICS ─── */}
          {activeTab === "analytics" && (
            <SectionCard title="Analytics & Tracking" icon={BarChart3}>
              <FormField label="Google Analytics Measurement ID" hint="e.g. G-XXXXXXXXXX">
                <input name="gaId" value={form.gaId || ""} onChange={handleChange} className={inputCls} placeholder="G-XXXXXXXXXX" />
              </FormField>
              <FormField label="Google Tag Manager ID" hint="e.g. GTM-XXXXXXX">
                <input name="gtmId" value={form.gtmId || ""} onChange={handleChange} className={inputCls} placeholder="GTM-XXXXXXX" />
              </FormField>
              <FormField label="Facebook Pixel ID">
                <input name="fbPixelId" value={form.fbPixelId || ""} onChange={handleChange} className={inputCls} placeholder="1234567890" />
              </FormField>
            </SectionCard>
          )}

          {/* ─── TAB: ADVANCED ─── */}
          {activeTab === "advanced" && (
            <>
              <SectionCard title="Custom CSS / JS" icon={Code}>
                <FormField label="Custom CSS" hint="Injected into this page's <head>">
                  <textarea name="customCss" value={form.customCss || ""} onChange={handleChange} rows={8} className={textareaCls + " font-mono text-xs"} placeholder=".hero { color: red; }" />
                </FormField>
                <FormField label="Custom JavaScript" hint="Injected before </body>">
                  <textarea name="customJs" value={form.customJs || ""} onChange={handleChange} rows={8} className={textareaCls + " font-mono text-xs"} placeholder="console.log('Hello!');" />
                </FormField>
              </SectionCard>

              <SectionCard title="Security" icon={Lock} defaultOpen={false}>
                <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-xl">
                  <div>
                    <div className="text-sm font-semibold text-zinc-800">Password Protected</div>
                    <div className="text-xs text-zinc-500">Require a password to view this page</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.passwordProtected || false}
                    onChange={e => update("passwordProtected", e.target.checked)}
                    className="w-5 h-5 accent-indigo-600 cursor-pointer"
                  />
                </div>
                {form.passwordProtected && (
                  <FormField label="Page Password">
                    <input type="password" name="pagePassword" value={form.pagePassword || ""} onChange={handleChange} className={inputCls} />
                  </FormField>
                )}
              </SectionCard>
            </>
          )}

          {/* Save Button at bottom */}
          <div className="flex justify-end gap-3 pb-8 pt-4">
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors shadow disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
