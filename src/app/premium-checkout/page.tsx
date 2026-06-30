"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { getPublishedTemplates } from "@/lib/adminFirestore";
import type { FirestoreTemplate } from "@/lib/adminTypes";
import { CheckCircle2, Lock, ShieldCheck, ChevronRight, Download, Share2, Sparkles, AlertCircle, Crown, X } from "lucide-react";
import { hasUserPurchasedTemplate } from "@/lib/firestore";
import { getPaymentSettings, PaymentSettings } from "@/lib/paymentService";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get("templateId");
  const price = searchParams.get("price") || "199";
  const actionParam = searchParams.get("action");
  const formatParam = searchParams.get("format");
  
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState<FirestoreTemplate | any | null>(null);
  const [isPaid, setIsPaid] = useState(false);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecking(false);
    });
    
    // Fetch payment settings
    getPaymentSettings().then(setPaymentSettings);

    return () => unsub();
  }, []);

  useEffect(() => {
    async function loadTemplate() {
      if (!templateId) return;
      
      try {
        const { getPublishedTemplates } = await import('@/lib/adminFirestore');
        const published = await getPublishedTemplates();
        const dbTpl = published.find(t => t.id === templateId);
        if (dbTpl) {
          setTemplate(dbTpl);
        } else {
          console.error("Template not found.");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadTemplate();
  }, [templateId]);

  useEffect(() => {
    async function checkPurchase() {
      if (user && templateId) {
        const paid = await hasUserPurchasedTemplate(user.uid, templateId);
        setIsPaid(paid);
      }
    }
    checkPurchase();
  }, [user, templateId]);

  if (authChecking || loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7]">
        <div className="w-8 h-8 border-4 border-[#8B1A1A] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-[#8B1A1A] font-medium">Loading checkout...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7] p-4 text-center">
        <ShieldCheck className="w-16 h-16 text-[#8B1A1A] mb-4 opacity-50" />
        <h2 className="text-2xl font-bold text-[#4E3560] mb-2">Login Required</h2>
        <p className="text-zinc-600 max-w-md mb-6">You must be logged in to purchase a premium template.</p>
        <button 
          onClick={() => router.push(`/auth?returnUrl=/premium-checkout?templateId=${templateId}`)}
          className="bg-[#8B1A1A] text-white px-8 py-3 rounded-full font-bold hover:bg-[#721515] transition-colors"
        >
          Login to Continue
        </button>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7] p-4 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4 opacity-50" />
        <h2 className="text-2xl font-bold text-zinc-800 mb-2">Template Not Found</h2>
        <p className="text-zinc-500 max-w-md mb-6">The template you are trying to purchase does not exist or has been removed.</p>
        <button 
          onClick={() => router.push("/templates")}
          className="bg-zinc-800 text-white px-8 py-3 rounded-full font-bold hover:bg-zinc-700 transition-colors"
        >
          Browse Templates
        </button>
      </div>
    );
  }

  if (isPaid) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7] p-4 text-center">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-bold text-[#4E3560] mb-2">Already Purchased!</h2>
        <p className="text-zinc-600 max-w-md mb-8">You have already unlocked this premium template.</p>
        <button 
          onClick={() => router.push(`/editor/${templateId}`)}
          className="bg-[#8B1A1A] text-white px-8 py-3 rounded-full font-bold hover:bg-[#721515] transition-colors"
        >
          Continue Editing
        </button>
      </div>
    );
  }

  // Derive template details
  const name = template.name;
  const category = template.category;
  let templatePrice = 199;
  if ("price" in template && typeof template.price === "number" && template.price > 0) {
    templatePrice = template.price;
  }
  let previewUrl = "";
  if ("thumbnailBase64" in template && template.thumbnailBase64) {
    previewUrl = template.thumbnailBase64;
  } else if ("previewUrl" in template && typeof template.previewUrl === "string") {
    previewUrl = template.previewUrl;
  } else if ("thumbnail" in template && typeof (template as any).thumbnail === "string") {
    previewUrl = (template as any).thumbnail;
  }

  const [payCountdown, setPayCountdown] = useState<number | null>(null);

  useEffect(() => {
    if (payCountdown === null) return;
    if (payCountdown === 0) {
      if (paymentSettings?.provider === "demo") {
        let redirectUrl = `/payment-processing?templateId=${templateId}&amount=${price}`;
        if (actionParam) redirectUrl += `&action=${actionParam}`;
        if (formatParam) redirectUrl += `&format=${formatParam}`;
        router.push(redirectUrl);
      } else {
        alert(`${paymentSettings?.provider} integration coming soon!`);
      }
      return;
    }
    const timer = setTimeout(() => {
      setPayCountdown(payCountdown - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [payCountdown, router, templateId, templatePrice, paymentSettings]);

  const handlePay = () => {
    setPayCountdown(3);
  };

  const handleContinueWithWatermark = () => {
    router.push(`/editor/${templateId}?watermark=true`);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] font-sans pb-20">
      {payCountdown !== null && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex flex-col items-center justify-center text-white">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center text-zinc-800 shadow-2xl border border-amber-100 flex flex-col items-center">
            <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-4 text-[#8B1A1A]">
              <Crown className="w-8 h-8 animate-bounce" />
            </div>
            <h3 className="text-xl font-bold text-[#4E3560] mb-2">Connecting Securely...</h3>
            <p className="text-zinc-500 text-sm mb-4">Redirecting to Cashfree payment gateway in</p>
            <div className="text-5xl font-black text-[#8B1A1A] animate-pulse">{payCountdown}</div>
          </div>
        </div>
      )}
      {/* Header */}
      <header className="bg-white border-b border-[#F0E6D2] px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-2">
          <button onClick={() => router.back()} className="text-zinc-400 hover:text-zinc-800 transition-colors">
            <X className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold text-[#4E3560] ml-2 font-serif">WISH ME INVITES</h1>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200">
          <Lock className="w-4 h-4" /> Secure Checkout
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        {/* Demo Banner */}
        {paymentSettings?.provider === "demo" && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-4 mb-8 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold">Demo Payment Gateway Active</h3>
              <p className="text-sm opacity-90 mt-1">
                This payment is simulated for testing purposes. Real payments will be enabled after production deployment. No real transaction is required.
              </p>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-12 lg:gap-20 items-start">
          
          {/* Left Column: Product Info & Preview */}
          <div className="space-y-8">
            <div>
              <h2 className="text-4xl font-serif font-bold text-[#8B1A1A] mb-2">Unlock Premium Template</h2>
              <p className="text-zinc-600 text-lg">Purchase once, edit and export forever.</p>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#F0E6D2] flex flex-col sm:flex-row gap-6 items-center sm:items-start">
              {/* Preview Box */}
              <div className="w-48 h-64 bg-zinc-100 rounded-xl overflow-hidden flex-shrink-0 relative border border-zinc-200 shadow-inner">
                {previewUrl ? (
                  <img src={previewUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-300">
                    <Sparkles className="w-12 h-12" />
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-gradient-to-r from-amber-200 to-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1">
                  <Crown className="w-3 h-3" /> Premium
                </div>
              </div>

              <div className="flex-1 py-2 text-center sm:text-left">
                <div className="text-sm text-zinc-500 font-medium tracking-widest uppercase mb-1">{category}</div>
                <h3 className="text-2xl font-bold text-[#4E3560] mb-6">{name}</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-zinc-700">
                    <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                      <Download className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium">Download without watermark</span>
                  </div>
                  <div className="flex items-center gap-3 text-zinc-700">
                    <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                      <Share2 className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium">Share directly without watermark</span>
                  </div>
                  <div className="flex items-center gap-3 text-zinc-700">
                    <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium">High quality PDF & Image exports</span>
                  </div>
                  <div className="flex items-center gap-3 text-zinc-700">
                    <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium">Lifetime access & unlimited edits</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Checkout */}
          <div className="bg-white rounded-3xl p-8 shadow-xl border border-[#E8DCC4] sticky top-24">
            <h3 className="text-2xl font-bold text-[#4E3560] mb-6">Order Summary</h3>
            
            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center text-zinc-600">
                <span>Premium Template Unlock</span>
                <span className="font-medium text-zinc-900">₹{price}</span>
              </div>
              <div className="flex justify-between items-center text-zinc-600">
                <span>Tax</span>
                <span className="font-medium text-zinc-900">₹0</span>
              </div>
              <div className="border-t border-dashed border-zinc-200 pt-4 flex justify-between items-center">
                <span className="text-lg font-bold text-zinc-900">Total</span>
                <span className="text-3xl font-bold text-[#8B1A1A]">₹{price}</span>
              </div>
            </div>

            <div className="space-y-3 mb-8">
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Accepted Payment Methods</p>
              <div className="flex gap-2 flex-wrap">
                {["UPI", "Credit Card", "Debit Card", "Net Banking", "Wallet"].map((method) => (
                  <span key={method} className="bg-zinc-100 border border-zinc-200 text-zinc-600 text-xs px-3 py-1.5 rounded-md font-medium">
                    {method}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={handlePay}
              className="w-full bg-[#8B1A1A] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#721515] transition-all hover:shadow-lg hover:shadow-red-900/20 flex items-center justify-center gap-2 group"
            >
              Pay ₹{price} <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="mt-6 text-center">
              <button 
                onClick={handleContinueWithWatermark}
                className="text-sm text-zinc-500 hover:text-zinc-800 font-medium underline decoration-zinc-300 underline-offset-4"
              >
                Continue with Watermark
              </button>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

export default function PremiumCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FDFBF7]" />}>
      <CheckoutContent />
    </Suspense>
  );
}
