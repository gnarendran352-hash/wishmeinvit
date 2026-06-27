"use client";
import React from "react";
import { Gem, X, Mail } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  maintenanceMessage?: string;
}

export default function PaymentComingSoonModal({ isOpen, onClose, maintenanceMessage }: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative animate-in fade-in zoom-in duration-200">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-zinc-100 transition-colors z-10"
        >
          <X className="w-5 h-5 text-zinc-500" />
        </button>

        <div className="text-center pt-10 pb-8 px-6">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-100 to-amber-50 rounded-2xl mx-auto flex items-center justify-center mb-5 border border-amber-200/50 shadow-sm">
            <Gem className="w-8 h-8 text-amber-600" />
          </div>
          
          <h2 className="text-2xl font-black text-zinc-900 mb-2">Premium Template</h2>
          
          <p className="text-zinc-600 font-medium mb-4">
            {maintenanceMessage || "Online payment is not available yet."}
          </p>
          
          <div className="bg-zinc-50 p-4 rounded-xl border border-zinc-100 text-sm text-zinc-500 mb-8">
            Our payment gateway is currently being configured.<br/>
            Premium purchases will be available soon.
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-zinc-600 bg-zinc-100 hover:bg-zinc-200 transition-colors"
            >
              Close
            </button>
            <a
              href="mailto:support@wishmeinvites.com"
              className="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-gradient-to-r from-[#722F37] to-[#B76E79] hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" />
              Contact Us
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
