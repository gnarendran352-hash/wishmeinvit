"use client";

import React, { useEffect, useState } from "react";
import { getSystemSettings, updateSystemSettings, SystemSettings } from "@/lib/api";
import { Settings as SettingsIcon, Save, Loader2, AlertCircle } from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";

export default function SystemSettingsAdminPage() {
  const [settings, setSettings] = useState<SystemSettings>({
    websiteName: "",
    websiteUrl: "",
    contactEmail: "",
    supportPhone: "",
    address: "",
    timeZone: "UTC",
    currency: "INR",
    language: "en",
    defaultTheme: "light",
    maintenanceBanner: "",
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
    getSystemSettings()
      .then(setSettings)
      .catch((err) => {
        console.error(err);
        setMessage({ text: "Failed to load system settings.", type: "error" });
      })
      .finally(() => setLoading(false));
  }, [authed]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await updateSystemSettings(settings);
      setMessage({ text: "System settings saved successfully!", type: "success" });
    } catch (err) {
      console.error(err);
      setMessage({ text: "Failed to save system settings.", type: "error" });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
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
      <AdminSidebar active="/admin/system-settings" />
      <div className="flex-1 p-6 md:p-10 bg-zinc-50 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-[#722F37]">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-zinc-900">System Settings</h1>
            <p className="text-zinc-500 font-medium text-sm">Manage global website configuration and contact details.</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              General Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Website Name</label>
                <input
                  type="text"
                  name="websiteName"
                  value={settings.websiteName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Website URL</label>
                <input
                  type="url"
                  name="websiteUrl"
                  value={settings.websiteUrl}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                  required
                />
              </div>
            </div>
          </div>

          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Contact Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Support Email</label>
                <input
                  type="email"
                  name="contactEmail"
                  value={settings.contactEmail}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Support Phone</label>
                <input
                  type="text"
                  name="supportPhone"
                  value={settings.supportPhone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-zinc-700 mb-2">Physical Address</label>
                <textarea
                  name="address"
                  rows={2}
                  value={settings.address}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all resize-none"
                />
              </div>
            </div>
          </div>

          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span>
              Localization & Display
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Currency</label>
                <select
                  name="currency"
                  value={settings.currency}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Time Zone</label>
                <select
                  name="timeZone"
                  value={settings.timeZone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                >
                  <option value="UTC">UTC</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Default Theme</label>
                <select
                  name="defaultTheme"
                  value={settings.defaultTheme}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                  <option value="system">System Default</option>
                </select>
              </div>
            </div>
            
            <div className="mt-6 max-w-3xl">
              <label className="block text-sm font-bold text-zinc-700 mb-2">Maintenance Banner Text</label>
              <input
                type="text"
                name="maintenanceBanner"
                value={settings.maintenanceBanner}
                onChange={handleChange}
                placeholder="We are currently undergoing maintenance..."
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all"
              />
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
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
  );
}
