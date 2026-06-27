"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X, Crown, Sparkles, Shield, Download, Check,
  Loader2, Star, Zap, Image as ImageIcon, Droplets,
} from "lucide-react";
import { createPurchaseRecord, getPaymentMode } from "@/lib/cashfree";

export interface PaymentModalProps {
  templateName:           string;
  templateId:             string;
  price:                  number;         // in INR (e.g. 199)
  onClose:                () => void;
  onSuccess:              () => void;     // called after payment → clean export
  onContinueWithWatermark: () => void;    // called when user accepts watermark
  actionType?:            "download" | "share" | "export"; // what triggered the modal
}

const PERKS = [
  { icon: <Download   className="w-4 h-4" />, text: "Download without watermark" },
  { icon: <ImageIcon  className="w-4 h-4" />, text: "Export PNG / JPG / PDF — fully clean" },
  { icon: <Zap        className="w-4 h-4" />, text: "Unlimited re-downloads forever" },
  { icon: <Star       className="w-4 h-4" />, text: "WhatsApp share — clean image" },
  { icon: <Shield     className="w-4 h-4" />, text: "One-time payment, lifetime access" },
];

const ACTION_LABELS: Record<string, string> = {
  download: "Download",
  share:    "Share",
  export:   "Export",
};

export default function PaymentModal({
  templateName,
  templateId,
  price,
  onClose,
  onSuccess,
  onContinueWithWatermark,
  actionType = "download",
}: PaymentModalProps) {
  const [step, setStep] = useState<"confirm" | "processing" | "success">("confirm");
  const [error, setError] = useState<string | null>(null);

  const actionLabel = ACTION_LABELS[actionType] ?? "Download";

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  // Memoize watermark SVG background for illustration
  const watermarkPreview = useMemo(() => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="80">
      <text x="140" y="42" font-family="Montserrat,Arial,sans-serif" font-size="14" font-weight="700" fill="rgba(100,100,100,0.35)" text-anchor="middle" dominant-baseline="middle" transform="rotate(-25,140,42)" letter-spacing="3">WISH ME INVITES</text>
    </svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }, []);

  const handlePay = async () => {
    setStep("processing");
    setError(null);

    try {
      const { getAuth }    = await import("firebase/auth");
      const { app: fbApp } = await import("@/lib/firebase");
      const user = getAuth(fbApp).currentUser;
      if (!user) throw new Error("Please sign in to continue");

      const paymentMode = getPaymentMode();
      await createPurchaseRecord(user.uid, templateId, price, "INR", paymentMode);

      setStep("success");
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1800);

    } catch (err) {
      setStep("confirm");
      setError(err instanceof Error ? err.message : "Payment failed. Try again.");
      console.error("[PaymentModal] Error:", err);
    }
  };

  const handleContinueWithWatermark = () => {
    onContinueWithWatermark();
    onClose();
  };

  return (
    /* ── Backdrop ── */
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(6px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* ── Card ── */}
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* Header gradient bar */}
        <div className="h-1.5 bg-gradient-to-r from-[#722F37] via-[#D4AF37] to-[#B76E79]" />

        {/* Close button */}
        {step !== "processing" && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-all z-10"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="p-7">

          {/* ── CONFIRM step ── */}
          {step === "confirm" && (
            <>
              {/* Crown badge + title */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-[#B8952E] flex items-center justify-center shadow-lg flex-shrink-0">
                  <Crown className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-widest mb-0.5">⭐ Premium Template</p>
                  <p className="text-base font-extrabold text-[#1a0a0c] leading-tight">{templateName}</p>
                </div>
              </div>

              {/* Watermark preview illustration */}
              <div
                className="relative rounded-2xl overflow-hidden border border-zinc-100 mb-5"
                style={{ height: 80, background: "#f9f6f0" }}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: watermarkPreview,
                    backgroundRepeat: "repeat-x",
                    backgroundPosition: "center",
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white/80 backdrop-blur-sm rounded-lg px-3 py-1.5">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-[#D4AF37]" />
                      Watermark-protected until purchase
                    </p>
                  </div>
                </div>
              </div>

              {/* Perks list */}
              <div className="bg-gradient-to-br from-amber-50 to-rose-50 rounded-2xl p-4 mb-5 border border-amber-100">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Unlock Forever — What You Get
                </p>
                <ul className="flex flex-col gap-1.5">
                  {PERKS.map((p, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-xs text-zinc-700 font-medium">
                      <span className="text-[#722F37] flex-shrink-0">{p.icon}</span>
                      {p.text}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Demo notice */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-2.5 mb-5 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <p className="text-xs text-blue-700 font-medium">
                  <span className="font-bold">Demo Mode:</span> Simulated payment — no real charge.
                </p>
              </div>

              {/* Price */}
              <div className="mb-4">
                <p className="text-3xl font-extrabold text-[#1a0a0c]">
                  ₹{price}
                  <span className="text-sm font-normal text-zinc-400 ml-1">one-time</span>
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">Template unlocked permanently for your account</p>
              </div>

              {error && (
                <p className="text-xs text-red-500 bg-red-50 rounded-xl px-3 py-2 mb-3 border border-red-100">{error}</p>
              )}

              {/* ── PRIMARY CTA: Pay Now ── */}
              <button
                onClick={handlePay}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#722F37] to-[#A0414D] text-white font-extrabold text-base shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 mb-3"
              >
                <Crown className="w-5 h-5" />
                Pay ₹{price} — Remove Watermark
              </button>

              {/* ── SECONDARY CTA: Continue With Watermark ── */}
              <button
                onClick={handleContinueWithWatermark}
                className="w-full py-3 rounded-2xl border border-zinc-200 text-zinc-600 font-bold text-sm hover:bg-zinc-50 hover:border-zinc-300 transition-all flex items-center justify-center gap-2"
              >
                <Droplets className="w-4 h-4 text-zinc-400" />
                {actionLabel} with Watermark
              </button>

              <p className="text-center text-[10px] text-zinc-300 mt-3">
                Secured by Cashfree Payments · One-time unlock · No subscription
              </p>
            </>
          )}

          {/* ── PROCESSING step ── */}
          {step === "processing" && (
            <div className="py-10 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#722F37] to-[#D4AF37] flex items-center justify-center animate-pulse">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#1a0a0c]">Processing Payment</p>
                <p className="text-sm text-zinc-500 mt-1">Please wait, don&apos;t close this window…</p>
              </div>
            </div>
          )}

          {/* ── SUCCESS step ── */}
          {step === "success" && (
            <div className="py-10 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg">
                <Check className="w-8 h-8 text-white" strokeWidth={3} />
              </div>
              <div>
                <p className="text-xl font-extrabold text-[#1a0a0c]">Template Unlocked! 🎉</p>
                <p className="text-sm text-zinc-500 mt-1">
                  Watermark removed. Downloading your clean invitation…
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {["No Watermark", "HD Quality", "Forever Yours"].map(tag => (
                  <span key={tag} className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-100">
                    ✓ {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
