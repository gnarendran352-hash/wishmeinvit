"use client";

import React, { useEffect, useState } from "react";
import { Loader2, CheckCircle } from "lucide-react";
import { processPayment } from "../services/paymentService";
import { usePremium } from "../hooks/usePremium";

interface Props {
  open: boolean;
  onSuccess: () => void;
}

export default function PaymentDialog({ open, onSuccess }: Props) {
  const { paymentStatus, setPaymentStatus, setPremiumUnlocked } = usePremium();
  const [message, setMessage] = useState("Processing Payment...");

  useEffect(() => {
    if (open) {
      setPaymentStatus("processing");
      setMessage("Processing Payment...");
      
      processPayment().then((res) => {
        setPaymentStatus("success");
        if (res.message) setMessage(res.message);
        setPremiumUnlocked(true);
      });
    }
  }, [open, setPaymentStatus, setPremiumUnlocked]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-white rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl flex flex-col items-center text-center scale-100 animate-in fade-in zoom-in duration-200">
        
        {paymentStatus === "processing" && (
          <>
            <div className="w-16 h-16 bg-[#722F37]/10 rounded-full flex items-center justify-center mb-6">
              <Loader2 className="w-8 h-8 text-[#722F37] animate-spin" />
            </div>
            <h3 className="text-xl font-bold text-zinc-900 mb-2">{message}</h3>
            <p className="text-zinc-500 text-sm">Please do not close this window.</p>
          </>
        )}

        {paymentStatus === "success" && (
          <>
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6 scale-in-center animate-in zoom-in duration-300">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-zinc-900 mb-2">{message}</h3>
            <p className="text-zinc-500 text-sm mb-6">You can now download without watermarks.</p>
            <button
              onClick={onSuccess}
              className="w-full py-3.5 bg-zinc-900 hover:bg-black text-white font-bold rounded-xl transition-all active:scale-[0.98]"
            >
              Continue
            </button>
          </>
        )}

      </div>
    </div>
  );
}
