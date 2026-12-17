"use client";
import React, { useState } from "react";
import { Gift, Gem, CheckCircle2, X, Loader2 } from "lucide-react";
import PaymentDialog from "./PaymentDialog";
import { usePremium } from "../hooks/usePremium";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onContinueFree: () => void;
  paymentGatewayEnabled?: boolean;
  onComingSoon?: () => void;
}

export default function PremiumModal({ isOpen, onClose, onContinueFree, paymentGatewayEnabled = true, onComingSoon }: Props) {
  const { setExportMode } = usePremium();
  const [showPayment, setShowPayment] = useState(false);

  const [isSimulatingPayment, setIsSimulatingPayment] = useState(false);

  if (!isOpen) return null;

  const handleContinueFree = () => {
    setExportMode("free");
    onContinueFree();
  };

  const handlePayNow = () => {
    setIsSimulatingPayment(true);
    setTimeout(() => {
      setIsSimulatingPayment(false);
      handlePaymentSuccess();
    }, 3000);
  };

  const handlePaymentSuccess = () => {
    setShowPayment(false);
    setExportMode("premium");
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden relative">
          
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-zinc-100 transition-colors z-10"
          >
            <X className="w-5 h-5 text-zinc-500" />
          </button>

          <div className="text-center pt-10 pb-6 px-6">
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="text-3xl">👑</span>
              <h2 className="text-3xl font-black text-zinc-900">Unlock Premium Template</h2>
            </div>
            <p className="text-zinc-500 text-lg">
              This template contains premium design elements.<br />
              Choose how you'd like to continue.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-6 p-8 bg-zinc-50/50">
            {/* Card 1: Continue Free */}
            <div className="flex-1 bg-white rounded-2xl p-8 border-2 border-zinc-200 hover:border-zinc-300 transition-all shadow-sm flex flex-col relative group">
              <div className="w-16 h-16 bg-zinc-100 rounded-2xl flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform">
                🎁
              </div>
              <h3 className="text-2xl font-bold text-zinc-900 mb-2">Continue Free</h3>
              <p className="text-zinc-500 mb-8">Download or Share with Watermark</p>
              
              <div className="space-y-4 mb-10 flex-1">
                {["Free", "Instant", "Watermark Added"].map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-zinc-400" />
                    <span className="text-zinc-600 font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={handleContinueFree}
                className="w-full py-4 rounded-xl font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 transition-colors"
              >
                Continue Free
              </button>
            </div>

            {/* Card 2: Unlock Premium */}
            <div className="flex-1 bg-white rounded-2xl p-8 border-2 border-[#722F37] shadow-xl shadow-[#722F37]/10 flex flex-col relative group transform md:-translate-y-2">
              <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-[#D4AF37] to-[#722F37]" />
              
              <div className="w-16 h-16 bg-gradient-to-br from-[#722F37]/10 to-[#D4AF37]/10 rounded-2xl flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform">
                💎
              </div>
              <h3 className="text-2xl font-bold text-[#722F37] mb-2">Unlock Premium</h3>
              <p className="text-zinc-500 mb-8">Remove watermark permanently</p>
              
              <div className="space-y-4 mb-10 flex-1">
                {["No Watermark", "High Quality", "Premium Experience"].map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    <span className="text-zinc-800 font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={handlePayNow}
                disabled={isSimulatingPayment}
                className="w-full py-4 rounded-xl font-black text-white bg-gradient-to-r from-[#722F37] to-[#B76E79] shadow-lg shadow-[#722F37]/25 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:translate-y-0"
              >
                {isSimulatingPayment ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing Payment...</> : "Pay Now"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <PaymentDialog open={showPayment} onSuccess={handlePaymentSuccess} />
    </>
  );
}
