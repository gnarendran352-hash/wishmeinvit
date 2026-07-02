"use client";

import React, { useEffect, useState } from "react";
import { getFeatureToggles, updateFeatureToggles, FeatureToggles } from "@/lib/api";
import { Zap, Save, Loader2, AlertCircle } from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";

export default function FeatureTogglesAdminPage() {
  const [toggles, setToggles] = useState<FeatureToggles>({
    maintenanceMode: false,
    watermark: true,
    premiumDownloads: true,
    userRegistration: true,
    googleLogin: true,
    emailVerification: false,
    newsletter: false,
    blog: true,
    reviews: true,
    analytics: true,
    referralSystem: false,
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
    getFeatureToggles()
      .then(setToggles)
      .catch((err) => {
        console.error(err);
        setMessage({ text: "Failed to load feature toggles.", type: "error" });
      })
      .finally(() => setLoading(false));
  }, [authed]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await updateFeatureToggles(toggles);
      setMessage({ text: "Feature toggles saved successfully!", type: "success" });
    } catch (err) {
      console.error(err);
      setMessage({ text: "Failed to save feature toggles.", type: "error" });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleToggle = (key: keyof FeatureToggles) => {
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#722F37]" />
      </div>
    );
  }

  if (!authed) return null;

  const toggleItems: { key: keyof FeatureToggles, label: string, desc: string }[] = [
    { key: "maintenanceMode", label: "Maintenance Mode", desc: "Show a maintenance banner and restrict non-admin access." },
    { key: "watermark", label: "Watermark (Free Users)", desc: "Enforce watermarks on free templates or free downloads." },
    { key: "premiumDownloads", label: "Premium Downloads", desc: "Allow users to purchase and download premium templates." },
    { key: "userRegistration", label: "User Registration", desc: "Allow new users to sign up for accounts." },
    { key: "googleLogin", label: "Google Login", desc: "Enable Google OAuth login." },
    { key: "emailVerification", label: "Require Email Verification", desc: "Force users to verify email before downloading." },
    { key: "newsletter", label: "Newsletter Section", desc: "Show the newsletter subscription box on the homepage." },
    { key: "blog", label: "Blog Module", desc: "Enable the blog section of the website." },
    { key: "reviews", label: "User Reviews", desc: "Show testimonials and reviews on the homepage." },
    { key: "analytics", label: "Google Analytics / Tracking", desc: "Enable front-end tracking scripts." },
    { key: "referralSystem", label: "Referral System", desc: "Enable the user referral and rewards system." },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/feature-toggles" />
      <div className="flex-1 p-6 md:p-10 bg-zinc-50 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-[#722F37]">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-zinc-900">Feature Toggles</h1>
            <p className="text-zinc-500 font-medium text-sm">Instantly enable or disable major website features.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {toggleItems.map((item) => (
                <div key={item.key} className="flex items-center justify-between p-5 bg-zinc-50 rounded-2xl border border-zinc-200 hover:border-zinc-300 transition-colors">
                  <div className="pr-4">
                    <h3 className="font-bold text-zinc-900">{item.label}</h3>
                    <p className="text-xs text-zinc-500 mt-1">{item.desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={toggles[item.key]}
                      onChange={() => handleToggle(item.key)}
                    />
                    <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between">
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
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
  );
}
