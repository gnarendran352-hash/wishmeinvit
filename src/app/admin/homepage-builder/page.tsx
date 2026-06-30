"use client";

import React, { useEffect, useState } from "react";
import { getHomepageSettings, updateHomepageSettings, HomepageSettings } from "@/lib/cmsService";
import { Globe, Save, Loader2, AlertCircle } from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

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
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        setAuthed(true);
      } else {
        window.location.href = "/admin/login";
      }
      setAuthLoading(false);
    });
    return () => unsub();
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
    const vals = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
    setSettings(prev => ({ ...prev, [e.target.name]: vals }));
  };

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

          {/* Trending Section */}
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

          {/* Custom Section Titles */}
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#722F37]"></span>
              Custom Text Sections
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Wedding Website Title</label>
                <input type="text" name="weddingWebsiteSectionTitle" value={settings.weddingWebsiteSectionTitle || ""} onChange={handleChange} placeholder="Explore Wedding Website Templates" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Testimonials Title</label>
                <input type="text" name="testimonialsSectionTitle" value={settings.testimonialsSectionTitle || ""} onChange={handleChange} placeholder="Loved by Thousands of Couples" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm" />
              </div>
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
