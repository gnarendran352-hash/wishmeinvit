"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { createPurchaseRecord } from "@/lib/firestore";
import type { PurchaseRecord } from "@/lib/types";
import { getPaymentSettings, generateDemoTransactionId, generateDemoOrderId } from "@/lib/paymentService";

function ProcessingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get("templateId");
  const amountStr = searchParams.get("amount");
  const amount = parseInt(amountStr || "199", 10);
  const actionParam = searchParams.get("action");
  const formatParam = searchParams.get("format");
  
  const [user, setUser] = useState<User | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [delay, setDelay] = useState(3000);

  useEffect(() => {
    getPaymentSettings().then(s => {
      setDelay(s.demoSettings?.simulateDelay || 3000);
    });
  }, []);

  const steps = [
    "Connecting to Gateway...",
    "Verifying Transaction...",
    "Completing Order...",
  ];

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        router.push("/auth?returnUrl=/templates");
      }
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (!user || !templateId) return;

    // Simulate multi-step processing UI
    const interval = setInterval(() => {
      setStep((s) => Math.min(s + 1, steps.length - 1));
    }, 1500);

    const processPayment = async () => {
      try {
        const transactionId = generateDemoTransactionId();
        const orderId = generateDemoOrderId();
        
        const record: PurchaseRecord = {
          userId: user.uid,
          templateId,
          paymentStatus: "paid",
          paymentMethod: "demo_cashfree",
          amount,
          orderId,
          transactionId,
          purchasedAt: new Date().toISOString(),
        };

        await new Promise(resolve => setTimeout(resolve, delay));
        
        await createPurchaseRecord(record);
        
        let redirectUrl = `/payment-success?templateId=${templateId}&transactionId=${transactionId}&orderId=${orderId}&amount=${amount}`;
        if (actionParam) redirectUrl += `&action=${actionParam}`;
        if (formatParam) redirectUrl += `&format=${formatParam}`;
        
        router.push(redirectUrl);
      } catch (err: any) {
        console.error("Payment processing failed", err);
        setError("Failed to process payment. Please try again.");
      }
    };

    processPayment();

    return () => clearInterval(interval);
  }, [user, templateId, amount, router, delay]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7] p-4 text-center">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </div>
        <h2 className="text-2xl font-bold text-zinc-800 mb-2">Payment Failed</h2>
        <p className="text-zinc-600 mb-6">{error}</p>
        <button 
          onClick={() => router.back()}
          className="bg-[#8B1A1A] text-white px-8 py-3 rounded-full font-bold hover:bg-[#721515] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7]">
      <div className="w-16 h-16 border-4 border-[#8B1A1A] border-t-transparent rounded-full animate-spin mb-6"></div>
      <h2 className="text-2xl font-bold text-[#4E3560] mb-2">Processing Payment</h2>
      <p className="text-zinc-500 font-medium animate-pulse">{steps[step]}</p>
      
      <div className="mt-12 bg-blue-50 border border-blue-200 text-blue-800 text-xs px-4 py-2 rounded-md">
        <strong>Demo Mode:</strong> No actual charges are being made.
      </div>
    </div>
  );
}

export default function PaymentProcessingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FDFBF7]" />}>
      <ProcessingContent />
    </Suspense>
  );
}
