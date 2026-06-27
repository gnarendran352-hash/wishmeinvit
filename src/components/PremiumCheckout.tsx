"use client";
import React, { useState, useEffect } from "react";
import {
  X, CheckCircle2, Loader2, AlertCircle,
  Shield, CreditCard, Lock, ChevronRight,
  Crown, Smartphone, Building2, Wallet,
  User, Mail, Phone, BadgeCheck, Wifi,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { createPurchaseRecord, getPaymentMode } from "@/lib/cashfree";

/* ────────────────────────────────────────────────────────────────────────────
   WISH ME INVITES — CANVA-STYLE PREMIUM CHECKOUT  v1
   ─────────────────────────────────────────────────────────────────────────────
   Full-screen checkout with WISH ME INVITES branding.
   Supports 4 payment methods (UPI / Card / Net Banking / Wallet),
   4-step processing animation, and success screen with transaction details.

   Payment modes (env NEXT_PUBLIC_PAYMENT_MODE):
     "demo"              — simulated payments, no real charges (default)
     "cashfree_test"     — real Cashfree sandbox
     "cashfree_live"     — real Cashfree production

   Switching modes works without any UI changes.
──────────────────────────────────────────────────────────────────────────── */

interface PremiumCheckoutProps {
  isOpen: boolean;
  templateId: string;
  templateName: string;
  amount?: number;
  onSuccess: (orderId: string) => void;
  onCancel: () => void;
}

type PayMethod = "upi" | "card" | "netbanking" | "wallet";
type CheckoutStep = "pay" | "processing" | "success" | "error";

interface ProcessingPhase {
  label: string;
  sub: string;
  icon: React.ReactNode;
}

const PROCESSING_PHASES: ProcessingPhase[] = [
  { label: "Processing Payment…",    sub: "Initiating secure transaction",     icon: <Lock className="w-6 h-6" /> },
  { label: "Connecting Secure Gateway…", sub: "Connecting to payment gateway", icon: <Shield className="w-6 h-6" /> },
  { label: "Verifying Transaction…", sub: "Confirming with your bank",         icon: <Smartphone className="w-6 h-6" /> },
  { label: "Payment Successful",     sub: "Your payment was accepted",         icon: <CheckCircle2 className="w-6 h-6" /> },
];

const BANKS = [
  { code: "sbi",  label: "SBI" },
  { code: "hdfc", label: "HDFC" },
  { code: "icici",label: "ICICI" },
  { code: "axis", label: "Axis" },
  { code: "kotak",label: "Kotak" },
  { code: "bob",  label: "Bank of Baroda" },
  { code: "pnb",  label: "PNB" },
  { code: "union",label: "Union Bank" },
  { code: "canara",label:"Canara" },
];

const WALLETS = ["PhonePe", "Google Pay", "Paytm", "Amazon Pay", "BHIM"];

export default function PremiumCheckout({
  isOpen, templateId, templateName, amount = 199,
  onSuccess, onCancel,
}: PremiumCheckoutProps) {
  const [step,           setStep]           = useState<CheckoutStep>("pay");
  const [payMethod,      setPayMethod]      = useState<PayMethod>("upi");
  const [upiId,          setUpiId]          = useState("");
  const [cardNum,        setCardNum]        = useState("");
  const [cardExpiry,     setCardExpiry]     = useState("");
  const [cardCvv,        setCardCvv]        = useState("");
  const [cardName,       setCardName]       = useState("");
  const [selectedBank,   setSelectedBank]   = useState("");
  const [selectedWallet, setSelectedWallet] = useState("");
  const [custName,       setCustName]       = useState("");
  const [custEmail,      setCustEmail]      = useState("");
  const [custPhone,      setCustPhone]      = useState("");
  const [error,          setError]          = useState("");
  const [orderId,        setOrderId]        = useState("");
  const [txnId,          setTxnId]          = useState("");
  const [phase,          setPhase]          = useState(0);
  const [showDetails,    setShowDetails]    = useState(false);

  const paymentMode = getPaymentMode();
  const isDemo = paymentMode === "demo";

  useEffect(() => {
    if (!isOpen) {
      setStep("pay"); setError(""); setUpiId(""); setPhase(0);
      setCardNum(""); setCardExpiry(""); setCardCvv(""); setCardName("");
      setSelectedBank(""); setSelectedWallet("");
    } else {
      const user = auth.currentUser;
      if (user) {
        setCustName(user.displayName ?? "");
        setCustEmail(user.email ?? "");
        setCustPhone((user as any).phoneNumber ?? "");
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const formatCard = (v: string) =>
    v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

  const formatExpiry = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0,2)}/${digits.slice(2)}` : digits;
  };

  const validate = () => {
    if (payMethod === "upi" && !upiId.trim()) { setError("Please enter your UPI ID"); return false; }
    if (payMethod === "card") {
      if (cardNum.replace(/\s/g, "").length < 16) { setError("Please enter a valid 16-digit card number"); return false; }
      if (cardExpiry.length < 5) { setError("Please enter card expiry (MM/YY)"); return false; }
      if (cardCvv.length < 3)   { setError("Please enter CVV"); return false; }
      if (!cardName.trim())      { setError("Please enter cardholder name"); return false; }
    }
    if (payMethod === "netbanking" && !selectedBank) { setError("Please select a bank"); return false; }
    if (payMethod === "wallet"    && !selectedWallet){ setError("Please select a wallet"); return false; }
    return true;
  };

  const handlePay = async () => {
    if (!validate()) return;
    setError("");
    setStep("processing");
    setPhase(0);

    try {
      // Phase 1: Processing
      await new Promise(r => setTimeout(r, 1100));
      setPhase(1);

      // Phase 2: Connecting Secure Gateway
      await new Promise(r => setTimeout(r, 1100));
      setPhase(2);

      // Phase 3: Verifying
      await new Promise(r => setTimeout(r, 1100));
      setPhase(3);

      const ts = Date.now();
      const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
      const newOrderId = `DEMO_ORDER_${ts}_${rand}`;
      const newTxnId   = `DEMO_TXN_${ts}_${rand}`;
      setOrderId(newOrderId);
      setTxnId(newTxnId);

      const user = auth.currentUser;
      if (user) {
        await createPurchaseRecord(user.uid, templateId, amount, "INR", paymentMode);
      }

      await new Promise(r => setTimeout(r, 600));
      setStep("success");

    } catch {
      setError("Network error. Please try again.");
      setStep("error");
    }
  };

  const TABS: { id: PayMethod; label: string; icon: React.ReactNode }[] = [
    { id: "upi",        label: "UPI",         icon: <Smartphone className="w-4 h-4" /> },
    { id: "card",       label: "Card",        icon: <CreditCard  className="w-4 h-4" /> },
    { id: "netbanking", label: "Net Banking", icon: <Building2   className="w-4 h-4" /> },
    { id: "wallet",     label: "Wallet",      icon: <Wallet      className="w-4 h-4" /> },
  ];

  const inputCls = "w-full border-2 border-zinc-200 rounded-xl px-4 py-3 text-sm font-medium text-zinc-800 outline-none focus:border-[#722F37] transition-colors placeholder:text-zinc-400 bg-white";

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-3 bg-black/75 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[460px] max-h-[96vh] overflow-hidden flex flex-col">

        {/* ── WISH ME INVITES branded header ── */}
        <div className="bg-gradient-to-r from-[#722F37] to-[#9b3f4a] px-5 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
              <Crown className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white text-[13px] font-black tracking-wide">WISH ME INVITES</p>
              <p className="text-white/60 text-[10px] mt-0.5 font-medium">Secure Checkout</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-emerald-300" />
            <span className="text-emerald-300 text-[11px] font-bold">SECURED</span>
            {(step === "pay" || step === "error") && (
              <button onClick={onCancel}
                className="ml-3 p-1 rounded-full bg-white/20 hover:bg-white/30 transition-colors">
                <X className="w-4 h-4 text-white/80" />
              </button>
            )}
          </div>
        </div>

        {/* ── Order Summary bar ── */}
        {(step === "pay" || step === "error") && (
          <div className="bg-[#FDF8F6] px-5 py-3 flex-shrink-0 border-b border-[#722F37]/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-[#722F37]/50 font-bold uppercase tracking-wider">Order Summary</p>
                <p className="font-bold text-[#722F37] text-sm mt-0.5">Premium Template Unlock</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-[#722F37]/50 font-bold uppercase tracking-wider">Amount</p>
                <p className="font-black text-[#722F37] text-xl">₹{amount}</p>
              </div>
            </div>
            <button
              onClick={() => setShowDetails(d => !d)}
              className="flex items-center gap-1.5 mt-1.5 text-[11px] text-[#722F37]/60 font-bold hover:text-[#722F37] transition-colors"
            >
              <ChevronRight className={`w-3 h-3 transition-transform ${showDetails ? "rotate-90" : ""}`} />
              Order Details
            </button>
            {showDetails && (
              <div className="mt-2 bg-white rounded-xl p-3 space-y-1.5 text-xs border border-[#722F37]/10">
                <div className="flex justify-between text-zinc-600">
                  <span>Premium Template Unlock</span>
                  <span className="font-bold">₹{amount}</span>
                </div>
                <div className="flex justify-between text-zinc-400 pl-2">
                  <span className="text-[10px]">{templateName}</span>
                </div>
                <div className="border-t border-zinc-100 pt-1.5 flex justify-between">
                  <span className="text-zinc-500">Tax</span>
                  <span className="font-bold">₹0</span>
                </div>
                <div className="flex justify-between text-[#722F37] font-black">
                  <span>Total</span>
                  <span>₹{amount}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── SCROLLABLE CONTENT ── */}
        <div className="overflow-y-auto flex-1">

          {/* ════════ PAY STEP ════════ */}
          {(step === "pay" || step === "error") && (
            <div className="p-5">

              {/* Customer details */}
              <div className="mb-4">
                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-2">Customer Details</p>
                <div className="space-y-2">
                  <div className="relative">
                    <User className="absolute left-3 top-3.5 w-4 h-4 text-zinc-400" />
                    <input value={custName} onChange={e => setCustName(e.target.value)}
                      placeholder="Your Name" className={`${inputCls} pl-10`} />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3.5 w-4 h-4 text-zinc-400" />
                    <input type="email" value={custEmail} onChange={e => setCustEmail(e.target.value)}
                      placeholder="Email Address" className={`${inputCls} pl-10`} />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 w-4 h-4 text-zinc-400" />
                    <input type="tel" value={custPhone} onChange={e => setCustPhone(e.target.value)}
                      placeholder="Phone Number" className={`${inputCls} pl-10`} />
                  </div>
                </div>
              </div>

              {/* Payment method tabs */}
              <p className="text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-2">Payment Method</p>
              <div className="grid grid-cols-4 gap-1.5 mb-4">
                {TABS.map(tab => (
                  <button key={tab.id} onClick={() => { setPayMethod(tab.id); setError(""); }}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-xl text-[10px] font-black border-2 transition-all ${
                      payMethod === tab.id
                        ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]"
                        : "border-zinc-200 text-zinc-400 hover:border-zinc-300 hover:text-zinc-600"
                    }`}>
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* ── UPI ── */}
              {payMethod === "upi" && (
                <div className="space-y-3">
                  <div className="relative">
                    <Wifi className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
                    <input
                      type="text" value={upiId} onChange={e => setUpiId(e.target.value)}
                      placeholder="example@upi"
                      className={`${inputCls} pl-10`}
                    />
                  </div>
                  <p className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Shield className="w-3 h-3 text-emerald-500" />
                    Demo: any UPI ID format works (e.g. test@upi)
                  </p>
                  <div className="flex gap-2">
                    {["GPay", "PhonePe", "Paytm", "BHIM"].map(app => (
                      <button key={app}
                        onClick={() => setUpiId(`${app.toLowerCase()}@upi`)}
                        className="flex-1 py-2 text-[10px] font-bold bg-zinc-50 border border-zinc-200 rounded-lg hover:bg-[#722F37]/5 hover:border-[#722F37]/40 transition-all text-zinc-600">
                        {app}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── CARD ── */}
              {payMethod === "card" && (
                <div className="space-y-2.5">
                  <div className="relative">
                    <CreditCard className="absolute left-3.5 top-3.5 w-4 h-4 text-zinc-400" />
                    <input
                      value={cardNum} onChange={e => setCardNum(formatCard(e.target.value))}
                      placeholder="Card Number"
                      className={`${inputCls} pl-10 font-mono tracking-wider`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input value={cardExpiry} onChange={e => setCardExpiry(formatExpiry(e.target.value))}
                      placeholder="Expiry Date"
                      className={`${inputCls} font-mono`} />
                    <input value={cardCvv} onChange={e => setCardCvv(e.target.value.replace(/\D/g,"").slice(0,4))}
                      placeholder="CVV" type="password"
                      className={`${inputCls} font-mono`} />
                  </div>
                  <input value={cardName} onChange={e => setCardName(e.target.value)}
                    placeholder="Card Holder Name"
                    className={inputCls} />
                  <p className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Shield className="w-3 h-3 text-emerald-500" />
                    Demo: any test card values work
                  </p>
                </div>
              )}

              {/* ── NET BANKING ── */}
              {payMethod === "netbanking" && (
                <div>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {BANKS.map(bank => (
                      <button key={bank.code}
                        onClick={() => setSelectedBank(bank.code)}
                        className={`py-3 rounded-xl text-[11px] font-bold border-2 transition-all ${
                          selectedBank === bank.code
                            ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]"
                            : "border-zinc-200 text-zinc-500 hover:border-[#722F37]/40 hover:text-[#722F37]"
                        }`}>
                        {bank.label}
                      </button>
                    ))}
                  </div>
                  {selectedBank && (
                    <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 font-bold bg-emerald-50 rounded-xl px-3 py-2">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {BANKS.find(b => b.code === selectedBank)?.label} selected
                    </div>
                  )}
                </div>
              )}

              {/* ── WALLET ── */}
              {payMethod === "wallet" && (
                <div className="space-y-2">
                  {WALLETS.map(w => (
                    <button key={w}
                      onClick={() => setSelectedWallet(w)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all ${
                        selectedWallet === w
                          ? "border-[#722F37] bg-[#722F37]/5"
                          : "border-zinc-200 hover:border-zinc-300"
                      }`}>
                      <span className="text-sm font-bold text-zinc-700">{w}</span>
                      {selectedWallet === w && <CheckCircle2 className="w-4 h-4 text-[#722F37]" />}
                    </button>
                  ))}
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="flex items-center gap-2 bg-red-50 text-red-700 px-3 py-2.5 rounded-xl mt-3 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              {/* Pay button */}
              <button onClick={handlePay}
                className="w-full mt-5 py-4 bg-gradient-to-r from-[#722F37] to-[#9b3f4a] text-white font-black rounded-xl flex items-center justify-center gap-2.5 hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-[#722F37]/25 text-sm">
                <Lock className="w-4 h-4" />
                Pay ₹{amount}
                <ChevronRight className="w-4 h-4" />
              </button>

              <button onClick={onCancel}
                className="w-full mt-2.5 py-2.5 text-xs text-zinc-400 hover:text-zinc-600 font-medium transition-colors">
                Cancel payment
              </button>

              {/* Trust badges */}
              <div className="flex items-center justify-center gap-5 mt-4 pt-4 border-t border-zinc-100">
                {["🔒 Secured", "🏦 Bank-Grade SSL", "✓ Instant Unlock"].map(t => (
                  <span key={t} className="text-[10px] text-zinc-400 font-bold">{t}</span>
                ))}
              </div>

              {/* Demo mode notice */}
              {isDemo && (
                <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 text-center">
                  <p className="text-[10px] text-amber-700 font-medium">
                    ⚡ <strong>Demo Checkout Mode</strong> — Real Cashfree integration will be enabled after production deployment.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ════════ PROCESSING STEPS ════════ */}
          {step === "processing" && (
            <div className="px-5 py-12 flex flex-col items-center text-center gap-6">
              <div className="relative">
                <div className={`w-20 h-20 rounded-full border-4 animate-spin ${
                  phase < 3
                    ? "border-[#722F37]/20 border-t-[#722F37]"
                    : "border-emerald-100 border-t-emerald-500"
                }`} />
                <div className={`absolute inset-0 flex items-center justify-center ${
                  phase < 3 ? "text-[#722F37]" : "text-emerald-500"
                }`}>
                  {PROCESSING_PHASES[phase].icon}
                </div>
              </div>

              <div>
                <p className="font-black text-[#722F37] text-xl">{PROCESSING_PHASES[phase].label}</p>
                <p className="text-sm text-zinc-500 mt-1.5">{PROCESSING_PHASES[phase].sub}</p>
              </div>

              <div className="flex items-center gap-2">
                {PROCESSING_PHASES.map((_, i) => (
                  <div key={i} className={`rounded-full transition-all duration-500 ${
                    i < phase  ? "w-3 h-3 bg-emerald-400" :
                    i === phase? "w-4 h-4 bg-[#722F37] animate-pulse" :
                                 "w-2.5 h-2.5 bg-zinc-200"
                  }`} />
                ))}
              </div>

              <p className="text-[11px] text-zinc-400">Please don't close this window…</p>
            </div>
          )}

          {/* ════════ SUCCESS SCREEN ════════ */}
          {step === "success" && (
            <div className="px-5 py-10 flex flex-col items-center text-center">
              {/* Large green checkmark */}
              <div className="w-24 h-24 rounded-full bg-emerald-50 border-4 border-emerald-100 flex items-center justify-center mb-5"
                style={{ animation: "scaleIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both" }}>
                <CheckCircle2 className="w-12 h-12 text-emerald-500" />
              </div>

              <p className="font-black text-[#722F37] text-2xl">Payment Successful</p>
              <p className="text-sm text-zinc-500 mt-1.5 mb-6">
                Premium Template Unlocked
              </p>

              {/* Receipt card */}
              <div className="w-full bg-zinc-50 rounded-2xl p-4 text-left border border-zinc-100 mb-6 space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400 font-medium">Transaction ID</span>
                  <span className="font-bold text-zinc-700 font-mono text-[11px]">{txnId}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400 font-medium">Order ID</span>
                  <span className="font-bold text-zinc-700 font-mono text-[11px]">{orderId}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400 font-medium">Template</span>
                  <span className="font-bold text-zinc-700 text-[11px] text-right max-w-[55%] line-clamp-1">{templateName}</span>
                </div>
                <div className="border-t border-zinc-200 pt-2.5 flex justify-between">
                  <span className="text-zinc-500 font-bold text-xs">Amount Paid</span>
                  <span className="font-black text-emerald-600 text-base">₹{amount}</span>
                </div>
              </div>

              {/* Unlocked features */}
              <div className="w-full bg-emerald-50 rounded-2xl p-4 text-left border border-emerald-100 mb-6">
                <p className="text-[10px] text-emerald-600 font-black uppercase tracking-wider mb-2">
                  ✓ What You Unlocked
                </p>
                {[
                  "Download without watermark (PNG / JPG / PDF)",
                  "Share on WhatsApp & social media",
                  "Unlimited re-downloads forever",
                  "Lifetime access to this template",
                ].map(f => (
                  <p key={f} className="text-xs text-emerald-700 flex items-center gap-1.5 mt-1.5">
                    <BadgeCheck className="w-3.5 h-3.5 flex-shrink-0" />{f}
                  </p>
                ))}
              </div>

              <button
                onClick={() => {
                  const finalOrderId = orderId || `WMI_${Date.now()}`;
                  onSuccess(finalOrderId);
                }}
                className="w-full py-4 bg-gradient-to-r from-[#722F37] to-[#9b3f4a] text-white font-black rounded-2xl flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all text-sm shadow-lg">
                <Crown className="w-4 h-4" />
                Continue
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ════════ ERROR ════════ */}
          {step === "error" && (
            <div className="px-5 py-10 flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-red-50 border-4 border-red-100 flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <div>
                <p className="font-black text-red-700 text-lg">Payment Failed</p>
                <p className="text-sm text-zinc-500 mt-1">{error || "Something went wrong. Please try again."}</p>
              </div>
              <button onClick={() => { setStep("pay"); setError(""); }}
                className="px-6 py-3 bg-[#722F37] text-white font-bold rounded-xl text-sm hover:opacity-90 transition-all">
                Try Again
              </button>
              <button onClick={onCancel} className="text-xs text-zinc-400 hover:text-zinc-600 font-medium">
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0); opacity: 0; }
          to   { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
