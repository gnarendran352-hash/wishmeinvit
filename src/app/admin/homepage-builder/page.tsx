"use client";

import React, { useEffect, useState } from "react";
import { getHomepageSettings, updateHomepageSettings, HomepageSettings } from "@/lib/cmsService";
import { Globe, Save, Loader2, AlertCircle } from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function HomepageBuilderAdminPage() {
  const [settings, setSettings] = useState<HomepageSettings>({
    heroHeading: "",
    heroSubheading: "",
    heroButtonText: "",
    heroButtonUrl: "",
    featuredCategories: [],
    popularTemplates: [],
    newsletterHeading: "",
    newsletterDescription: "",
    newsletterButtonText: "",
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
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
                <input
                  type="text"
                  name="heroHeading"
                  value={settings.heroHeading}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Subheading</label>
                <textarea
                  name="heroSubheading"
                  rows={2}
                  value={settings.heroSubheading}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all resize-none"
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">Button Text</label>
                  <input
                    type="text"
                    name="heroButtonText"
                    value={settings.heroButtonText}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">Button URL</label>
                  <input
                    type="text"
                    name="heroButtonUrl"
                    value={settings.heroButtonUrl}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                  />
                </div>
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
                  value={settings.newsletterHeading}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Description</label>
                <textarea
                  name="newsletterDescription"
                  rows={2}
                  value={settings.newsletterDescription}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Button Text</label>
                <input
                  type="text"
                  name="newsletterButtonText"
                  value={settings.newsletterButtonText}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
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
