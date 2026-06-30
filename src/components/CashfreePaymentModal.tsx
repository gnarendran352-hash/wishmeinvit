"use client";

import React, { useState } from "react";
import { Gem, X, ShieldCheck, Loader2, ArrowRight } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  templateId: string;
  price: string;
}

export default function CashfreePaymentModal({ isOpen, onClose, onSuccess, templateId, price }: Props) {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"initial" | "processing" | "success">("initial");

  if (!isOpen) return null;

  const handleDemoPayment = async () => {
    setLoading(true);
    setStep("processing");
    try {
      // 1. Call our backend to create an order
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId, amount: price, customerPhone: "9999999999", customerEmail: "demo@wishmeinvites.com" })
      });
      const data = await res.json();
      
      if (!data.success) {
        throw new Error("Failed to create order");
      }

      // 2. Simulate Cashfree JS SDK checkout popup & success callback
      setTimeout(() => {
        setStep("success");
        setLoading(false);
        // Call backend to verify payment
        fetch("/api/verify-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_id: data.order_id })
        }).then(() => {
          setTimeout(() => {
            onSuccess();
            onClose();
            setStep("initial");
          }, 1500);
        });
      }, 2000); // 2 sec simulated payment delay

    } catch (err) {
      console.error(err);
      setLoading(false);
      setStep("initial");
      alert("Payment failed");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative animate-in fade-in zoom-in duration-200">
        
        {step !== "processing" && (
          <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full hover:bg-zinc-100 transition-colors z-10">
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        )}

        <div className="text-center pt-10 pb-8 px-6">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-indigo-50 rounded-2xl mx-auto flex items-center justify-center mb-5 border border-indigo-200/50 shadow-sm">
            {step === "success" ? <ShieldCheck className="w-8 h-8 text-green-600" /> : <Gem className="w-8 h-8 text-indigo-600" />}
          </div>
          
          <h2 className="text-2xl font-black text-zinc-900 mb-2">
            {step === "success" ? "Payment Successful!" : "Premium Template"}
          </h2>
          
          <p className="text-zinc-600 font-medium mb-4">
            {step === "success" ? "Your template is unlocked. Downloading..." : `Unlock this premium template to remove the watermark and download in high quality.`}
          </p>

          {step === "initial" && (
            <>
              <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 mb-8 flex justify-between items-center">
                <span className="font-bold text-zinc-700">Total Price</span>
                <span className="text-lg font-black text-[#ec4899]">{price}</span>
              </div>

              <div className="flex gap-3">
                <button onClick={handleDemoPayment} disabled={loading}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-white transition-all flex items-center justify-center gap-2 hover:opacity-90 shadow-lg shadow-indigo-200"
                  style={{ background: "linear-gradient(135deg, #4f46e5, #3b82f6)" }}>
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>Pay with Cashfree (Demo) <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-zinc-400 mt-4 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3 h-3" /> 100% Secure Payments by Cashfree
              </p>
            </>
          )}

          {step === "processing" && (
            <div className="py-8 flex flex-col items-center">
              <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mb-4" />
              <p className="text-sm font-semibold text-zinc-500 animate-pulse">Processing your payment via Cashfree...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
