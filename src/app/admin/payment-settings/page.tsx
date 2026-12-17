"use client";

import React, { useEffect, useState } from "react";
import { getPaymentSettings, updatePaymentSettings, PaymentSettings } from "@/lib/paymentService";
import { CreditCard, Save, AlertCircle, Loader2 } from "lucide-react";
import { AdminSidebar } from "../AdminDashboard";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function PaymentSettingsAdminPage() {
  const [settings, setSettings] = useState<PaymentSettings>({
    paymentGatewayEnabled: false,
    paymentGatewayName: "Cashfree",
    sandboxMode: true,
    maintenanceMessage: "Online payment will be available soon."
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
    getPaymentSettings()
      .then((data) => {
        setSettings(data);
      })
      .catch((err) => {
        console.error(err);
        setMessage({ text: "Failed to load payment settings.", type: "error" });
      })
      .finally(() => {
        setLoading(false);
      });
  }, [authed]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await updatePaymentSettings(settings);
      setMessage({ text: "Payment settings saved successfully!", type: "success" });
    } catch (err) {
      console.error(err);
      setMessage({ text: "Failed to save payment settings.", type: "error" });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const checked = (e.target as HTMLInputElement).checked;
    
    setSettings(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-[#F7F6F3] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#722F37]" />
      </div>
    );
  }

  if (!authed) return null;

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/payment-settings" />
      <div className="flex-1 p-6 md:p-10 bg-zinc-50 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center text-[#722F37]">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-zinc-900">Payment Gateway Settings</h1>
            <p className="text-zinc-500 font-medium text-sm">Configure how premium template payments are handled</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Gateway Status
            </h2>

            <div className="space-y-6 max-w-2xl">
              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-2xl border border-zinc-200">
                <div>
                  <h3 className="font-bold text-zinc-900">Enable Payment Gateway</h3>
                  <p className="text-sm text-zinc-500">When disabled, premium downloads will show a Coming Soon message.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    name="paymentGatewayEnabled" 
                    className="sr-only peer" 
                    checked={settings.paymentGatewayEnabled}
                    onChange={handleChange}
                  />
                  <div className="w-14 h-7 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-500 shadow-inner"></div>
                </label>
              </div>

              {!settings.paymentGatewayEnabled && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="block text-sm font-bold text-zinc-700 mb-2">Coming Soon Message</label>
                  <textarea
                    name="maintenanceMessage"
                    rows={3}
                    value={settings.maintenanceMessage}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all resize-none"
                    placeholder="Enter the message to display when payments are disabled..."
                  />
                  <p className="text-xs text-zinc-500 mt-2 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> This message will be shown in the modal for all premium templates.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="p-8 border-b border-zinc-100">
            <h2 className="text-lg font-bold text-zinc-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Gateway Configuration
            </h2>

            <div className="space-y-6 max-w-2xl">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">Payment Provider</label>
                <select
                  name="paymentGatewayName"
                  value={settings.paymentGatewayName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#722F37]/40 transition-all appearance-none"
                >
                  <option value="Cashfree">Cashfree</option>
                  <option value="Razorpay" disabled>Razorpay (Coming Soon)</option>
                  <option value="Stripe" disabled>Stripe (Coming Soon)</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-2xl border border-zinc-200">
                <div>
                  <h3 className="font-bold text-zinc-900">Sandbox / Test Mode</h3>
                  <p className="text-sm text-zinc-500">Run transactions in a test environment without real money.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    name="sandboxMode" 
                    className="sr-only peer" 
                    checked={settings.sandboxMode}
                    onChange={handleChange}
                  />
                  <div className="w-14 h-7 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-500 shadow-inner"></div>
                </label>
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
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
  );
}
