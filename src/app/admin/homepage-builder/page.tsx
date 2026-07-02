"use client";

import React, { useEffect, useState } from "react";
import { getHomepageSettings, updateHomepageSettings, HomepageSettings } from "@/lib/api";
import { Globe, Save, Loader2, AlertCircle } from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";

export default function HomepageBuilderAdminPage() {
  const [settings, setSettings] = useState<Partial<HomepageSettings>>({
    heroHeading: "", heroSubheading: "", heroButtonText: "", heroButtonUrl: "",
    promoBannerEnabled: true, promoBannerText: "",
    categoriesSectionTitle: "", categoriesSectionSubtitle: "",
    recentSectionEnabled: true, recentSectionTitle: "",
    trendingSectionEnabled: true, trendingSectionTitle: "", trendingSectionOrder: 1, trendingSectionLimit: 4,
    tamilSectionEnabled: true, tamilSectionHeading: "", tamilSectionSubheading: "", tamilSectionDescription: "", tamilSectionOrder: 2, tamilSectionLimit: 4,
    whatsappSectionEnabled: true, whatsappSectionTitle: "", whatsappSectionOrder: 3, whatsappSectionLimit: 4,
    newsletterHeading: "", newsletterDescription: "", newsletterButtonText: "",
      popularTemplates: [],
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [authed, setAuthed] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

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
          setAuthed(true);
          setAuthLoading(false);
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

  useEffect(() => {
    if (!authed) return;
    getHomepageSettings()
      .then(setSettings)
      .catch((err) => {
        console.error(err);
        setMessage({ text: "Failed to load homepage settings.", type: "error" });
      })
      .finally(() => setLoading(false));
  }, [authed]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await updateHomepageSettings(settings);
      setMessage({ text: "Homepage settings saved successfully!", type: "success" });
    } catch (err) {
      console.error(err);
      setMessage({ text: "Failed to save homepage settings.", type: "error" });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleArrayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Keep empty strings while typing to preserve trailing commas
    const rawValue = e.target.value;
    const vals = rawValue.split(",").map(s => s.trimStart());
    
    // Only remove completely empty entries if they are not the last trailing comma
    const cleanedVals = vals.filter((val, idx) => val !== "" || idx === vals.length - 1);
    
    // If the entire input is empty, save an empty array
    if (rawValue.trim() === "") {
      setSettings(prev => ({ ...prev, [e.target.name]: [] }));
    } else {
      setSettings(prev => ({ ...prev, [e.target.name]: cleanedVals }));
    }
  };

  const handleCategoryTemplateChange = (category: string, value: string) => {
    setSettings((prev) => ({
      ...prev,
      categoryTemplates: {
        ...(prev.categoryTemplates || {}),
        [category]: value.trim()
      } as Record<string, string>
    }));
  };

  const exploreCategoriesList = [
    "Wedding", "House Warming", "Baby Shower", "Ear Piercing", "Sastiaporthi",
    "Birthday", "Engagement", "Birth Announcement", "Naming Ceremony",
    "Half Saree", "Arangetram"
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      setSettings(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else if (type === "number") {
      setSettings(prev => ({ ...prev, [name]: parseInt(value, 10) }));
    } else {
      setSettings(prev => ({ ...prev, [name]: value }));
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#722F37]" />
      </div>
    );
  }

  if (!authed) return null;

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/homepage-builder" />
      <div className="flex-1 p-6 md:p-10 bg-zinc-50 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-[#722F37]">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-zinc-900">Homepage Builder</h1>
            <p className="text-zinc-500 font-medium text-sm">Manage dynamic content for the main landing page.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          
          {/* Hero Section */}
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-pink-500"></span>
              Hero Section
            </h2>
            <div className="grid grid-cols-1 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Heading</label>
                <input type="text" name="heroHeading" value={settings.heroHeading || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Subheading</label>
                <textarea name="heroSubheading" rows={2} value={settings.heroSubheading || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none resize-none" required />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">Button Text</label>
                  <input type="text" name="heroButtonText" value={settings.heroButtonText || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">Button URL</label>
                  <input type="text" name="heroButtonUrl" value={settings.heroButtonUrl || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none" />
                </div>
              </div>
            </div>
          </div>

          {/* ── PROMO BANNER ── */}
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Promo Banner
            </h2>
            <div className="mb-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="promoBannerEnabled" checked={!!settings.promoBannerEnabled} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Promo Banner</span>
              </label>
            </div>
            <div className="max-w-3xl">
              <label className="block text-sm font-bold text-zinc-700 mb-2">Banner Text</label>
              <input type="text" name="promoBannerText" value={settings.promoBannerText || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
            </div>
          </div>

          {/* ── CATEGORIES SECTION ── */}
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              Explore Categories Section
            </h2>
            <div className="grid grid-cols-1 gap-6 max-w-3xl mb-8">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Section Title</label>
                <input type="text" name="categoriesSectionTitle" value={settings.categoriesSectionTitle || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Section Subtitle</label>
                <input type="text" name="categoriesSectionSubtitle" value={settings.categoriesSectionSubtitle || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-4">Category Cover Templates (Property IDs)</label>
              <p className="text-xs text-zinc-500 mb-4">Enter a specific Property ID (e.g. WMI-WI-01) for a category to use that template's cover image instead of the default placeholder.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
                {exploreCategoriesList.map(cat => (
                  <div key={cat} className="flex items-center gap-3">
                    <span className="w-40 text-sm font-semibold text-zinc-600">{cat}</span>
                    <input 
                      type="text" 
                      placeholder="Property ID" 
                      value={settings.categoryTemplates?.[cat] || ""}
                      onChange={(e) => handleCategoryTemplateChange(cat, e.target.value)}
                      className="flex-1 px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-lg text-sm" 
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── TRENDING SECTION ── */}
          <div className="p-8 border-b border-zinc-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                Trending Section
              </h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="trendingSectionEnabled" checked={!!settings.trendingSectionEnabled} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Title</label>
                <input type="text" name="trendingSectionTitle" value={settings.trendingSectionTitle || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Limit</label>
                <input type="number" name="trendingSectionLimit" value={settings.trendingSectionLimit || 4} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Order</label>
                <input type="number" name="trendingSectionOrder" value={settings.trendingSectionOrder || 1} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="mt-6 max-w-4xl">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Featured Templates (Overrides Trending)</label>
                <input type="text" name="trendingTemplates" value={(settings.trendingTemplates || []).join(", ")} onChange={handleArrayChange} placeholder="e.g. WMI-WI-01, WMI-WI-02" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
                <p className="text-xs text-zinc-400 mt-2">Enter specific Property IDs separated by commas to override the Trending feed.</p>
              </div>
            </div>

          {/* Tamil Section */}
          <div className="p-8 border-b border-zinc-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                Tamil Invitations Section
              </h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="tamilSectionEnabled" checked={!!settings.tamilSectionEnabled} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Heading</label>
                <input type="text" name="tamilSectionHeading" value={settings.tamilSectionHeading || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Subheading</label>
                <input type="text" name="tamilSectionSubheading" value={settings.tamilSectionSubheading || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Description</label>
                <textarea name="tamilSectionDescription" value={settings.tamilSectionDescription || ""} onChange={handleChange} rows={2} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm resize-none" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Limit</label>
                <input type="number" name="tamilSectionLimit" value={settings.tamilSectionLimit || 4} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Order</label>
                <input type="number" name="tamilSectionOrder" value={settings.tamilSectionOrder || 2} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="mt-6 max-w-4xl">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Featured Templates (Overrides Tamil)</label>
                <input type="text" name="tamilTemplates" value={(settings.tamilTemplates || []).join(", ")} onChange={handleArrayChange} placeholder="e.g. WMI-WI-01, WMI-WI-02" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
                <p className="text-xs text-zinc-400 mt-2">Enter specific Property IDs separated by commas to override the Tamil feed.</p>
              </div>
            </div>

          {/* WhatsApp Section */}
          <div className="p-8 border-b border-zinc-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                WhatsApp Invitations Section
              </h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="whatsappSectionEnabled" checked={!!settings.whatsappSectionEnabled} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Title</label>
                <input type="text" name="whatsappSectionTitle" value={settings.whatsappSectionTitle || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Limit</label>
                <input type="number" name="whatsappSectionLimit" value={settings.whatsappSectionLimit || 4} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Order</label>
                <input type="number" name="whatsappSectionOrder" value={settings.whatsappSectionOrder || 3} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="mt-6 max-w-4xl">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Featured Templates (Overrides WhatsApp)</label>
                <input type="text" name="whatsappTemplates" value={(settings.whatsappTemplates || []).join(", ")} onChange={handleArrayChange} placeholder="e.g. WMI-WI-01, WMI-WI-02" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
                <p className="text-xs text-zinc-400 mt-2">Enter specific Property IDs separated by commas to override the WhatsApp feed.</p>
              </div>
            </div>

          {/* Recent Designs & Featured Templates Section */}
          <div className="p-8 border-b border-zinc-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                Recent Designs Section
              </h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="recentSectionEnabled" checked={settings.recentSectionEnabled !== false} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 gap-6 max-w-3xl mb-8">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Title</label>
                <input type="text" name="recentSectionTitle" value={settings.recentSectionTitle || ""} onChange={handleChange} placeholder="Recent Designs" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
            </div>

            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#722F37]"></span>
              Featured Templates (Overrides Recent)
            </h2>
            <div className="max-w-4xl">
              <label className="block text-sm font-bold text-zinc-700 mb-2">Specific Property IDs (Comma-separated)</label>
              <input type="text" name="popularTemplates" value={(settings.popularTemplates || []).join(", ")} onChange={handleArrayChange} placeholder="e.g. WMI-WI-01, WMI-WI-02" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              <p className="text-xs text-zinc-400 mt-2">Enter specific Property IDs (like WMI-WI-01) separated by commas. These will be shown on the homepage Recent Designs section instead of just the most recent ones. Leave empty to auto-show the newest designs.</p>
            </div>
          </div>

          {/* Wedding Website Section */}
          <div className="p-8 border-b border-zinc-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                Wedding Website Templates Section
              </h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="weddingWebsiteSectionEnabled" checked={!!settings.weddingWebsiteSectionEnabled} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Title</label>
                <input type="text" name="weddingWebsiteSectionTitle" value={settings.weddingWebsiteSectionTitle || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Limit</label>
                <input type="number" name="weddingWebsiteSectionLimit" value={settings.weddingWebsiteSectionLimit || 4} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Order</label>
                <input type="number" name="weddingWebsiteSectionOrder" value={settings.weddingWebsiteSectionOrder || 4} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
            </div>
            <div className="mt-6 max-w-4xl">
              <label className="block text-sm font-bold text-zinc-700 mb-2">Featured Templates (Overrides Wedding Website)</label>
              <input type="text" name="weddingWebsiteTemplates" value={(settings.weddingWebsiteTemplates || []).join(", ")} onChange={handleArrayChange} placeholder="e.g. WMI-WI-01, WMI-WI-02" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              <p className="text-xs text-zinc-400 mt-2">Enter specific Property IDs separated by commas to override the Wedding Website feed.</p>
            </div>
          </div>

          {/* Testimonials Section */}
          <div className="p-8 border-b border-zinc-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-pink-500"></span>
                Loved by Thousands of Couples Section
              </h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="testimonialsSectionEnabled" checked={!!settings.testimonialsSectionEnabled} onChange={handleChange} className="w-4 h-4" />
                <span className="text-sm font-bold text-zinc-700">Enable Section</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Title</label>
                <input type="text" name="testimonialsSectionTitle" value={settings.testimonialsSectionTitle || ""} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Limit</label>
                <input type="number" name="testimonialsSectionLimit" value={settings.testimonialsSectionLimit || 4} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Display Order</label>
                <input type="number" name="testimonialsSectionOrder" value={settings.testimonialsSectionOrder || 5} onChange={handleChange} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
            </div>
            <div className="mt-6 max-w-4xl">
              <label className="block text-sm font-bold text-zinc-700 mb-2">Featured Templates (Overrides Testimonials)</label>
              <input type="text" name="testimonialsTemplates" value={(settings.testimonialsTemplates || []).join(", ")} onChange={handleArrayChange} placeholder="e.g. WMI-WI-01, WMI-WI-02" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              <p className="text-xs text-zinc-400 mt-2">Enter specific Property IDs separated by commas to override the Testimonials feed.</p>
            </div>
          </div>

          {/* Newsletter Section */}
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Newsletter Section
            </h2>

            <div className="grid grid-cols-1 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Heading</label>
                <input
                  type="text"
                  name="newsletterHeading"
                  value={settings.newsletterHeading || ""}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Description</label>
                <textarea
                  name="newsletterDescription"
                  rows={2}
                  value={settings.newsletterDescription || ""}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Button Text</label>
                <input
                  type="text"
                  name="newsletterButtonText"
                  value={settings.newsletterButtonText || ""}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-6 bg-zinc-50 flex items-center justify-between">
            <div>
              {message && (
                <div className={`text-sm font-bold flex items-center gap-2 animate-in fade-in ${message.type === "success" ? "text-emerald-600" : "text-rose-600"}`}>
                  <AlertCircle className="w-4 h-4" />
                  {message.text}
                </div>
              )}
            </div>
            
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] hover:from-[#5a252b] hover:to-[#9c5963] text-white rounded-xl font-bold shadow-md shadow-[#722F37]/20 transition-all flex items-center gap-2 disabled:opacity-70"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {saving ? "Saving..." : "Save Content"}
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
  );
}
