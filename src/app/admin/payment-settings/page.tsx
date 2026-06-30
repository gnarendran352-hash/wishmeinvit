"use client";
import React, { useState, useEffect } from "react";
import { AdminSidebar, ADMIN_NAV } from "../AdminDashboard";
import { getPaymentSettings, updatePaymentSettings, PaymentSettings, PaymentProviderType } from "@/lib/paymentService";
import { Save, AlertCircle, CheckCircle2, Loader2, CreditCard, TestTube2 } from "lucide-react";

export default function PaymentSettingsPage() {
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    async function fetchSettings() {
      try {
        const data = await getPaymentSettings();
        setSettings(data);
      } catch (err) {
        setMessage({ text: "Failed to load settings.", type: "error" });
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    setMessage({ text: "", type: "" });
    try {
      await updatePaymentSettings(settings);
      setMessage({ text: "Payment settings updated successfully.", type: "success" });
    } catch (err) {
      setMessage({ text: "Failed to update settings.", type: "error" });
    } finally {
      setSaving(false);
      setTimeout(() => setMessage({ text: "", type: "" }), 3000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex">
        <AdminSidebar active="/admin/payment-settings" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#8B1A1A] animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex">
      <AdminSidebar active="/admin/payment-settings" />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-[#F0E6D2] px-8 py-5 flex-shrink-0 z-10 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#4E3560]">Payment Settings</h1>
            <p className="text-sm text-zinc-500 mt-1">Configure payment gateways and testing modes.</p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-[#8B1A1A] text-white px-6 py-2.5 rounded-xl font-bold hover:bg-[#721515] transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-3xl mx-auto space-y-8">
            
            {message.text && (
              <div className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                <p className="font-medium">{message.text}</p>
              </div>
            )}

            {/* Provider Selection */}
            <div className="bg-white p-8 rounded-3xl border border-[#F0E6D2] shadow-sm">
              <h2 className="text-xl font-bold text-[#4E3560] mb-6 flex items-center gap-2">
                <CreditCard className="w-5 h-5" /> Active Payment Provider
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(["demo", "cashfree", "stripe"] as PaymentProviderType[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setSettings(s => s ? { ...s, provider: p } : null)}
                    className={`p-4 border-2 rounded-2xl text-left transition-all ${
                      settings?.provider === p 
                        ? "border-[#8B1A1A] bg-red-50" 
                        : "border-zinc-200 hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-zinc-800 capitalize">{p}</span>
                      {settings?.provider === p && <CheckCircle2 className="w-5 h-5 text-[#8B1A1A]" />}
                    </div>
                    <p className="text-xs text-zinc-500">
                      {p === "demo" ? "Simulates a successful payment. No real money charged." : `Live ${p} integration for real payments.`}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Demo Settings */}
            {settings?.provider === "demo" && (
              <div className="bg-white p-8 rounded-3xl border border-[#F0E6D2] shadow-sm">
                <h2 className="text-xl font-bold text-[#4E3560] mb-6 flex items-center gap-2">
                  <TestTube2 className="w-5 h-5" /> Demo Gateway Settings
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">Simulated Delay (ms)</label>
                    <input
                      type="number"
                      value={settings.demoSettings.simulateDelay}
                      onChange={(e) => setSettings(s => s ? { ...s, demoSettings: { simulateDelay: parseInt(e.target.value) || 3000 } } : null)}
                      className="w-full border border-zinc-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[#8B1A1A] outline-none"
                    />
                    <p className="text-xs text-zinc-500 mt-1">How long the demo processing screen should wait before redirecting.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Cashfree Settings (Placeholder) */}
            {settings?.provider === "cashfree" && (
              <div className="bg-white p-8 rounded-3xl border border-[#F0E6D2] shadow-sm opacity-60">
                <h2 className="text-xl font-bold text-[#4E3560] mb-6">Cashfree Configuration</h2>
                <p className="text-sm text-zinc-600 mb-4">Cashfree integration is planned for a future update. For now, please use the Demo gateway.</p>
              </div>
            )}

            {/* Stripe Settings (Placeholder) */}
            {settings?.provider === "stripe" && (
              <div className="bg-white p-8 rounded-3xl border border-[#F0E6D2] shadow-sm opacity-60">
                <h2 className="text-xl font-bold text-[#4E3560] mb-6">Stripe Configuration</h2>
                <p className="text-sm text-zinc-600 mb-4">Stripe integration is planned for a future update. For now, please use the Demo gateway.</p>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
