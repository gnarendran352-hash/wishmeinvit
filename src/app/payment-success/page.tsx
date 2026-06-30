"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, ChevronRight, FileText } from "lucide-react";
import Link from "next/link";

function SuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get("templateId");
  const transactionId = searchParams.get("transactionId") || "DEMO_TXN_RANDOM";
  const orderId = searchParams.get("orderId") || "DEMO_ORDER_RANDOM";
  const amount = searchParams.get("amount") || "199";
  const actionParam = searchParams.get("action");
  const formatParam = searchParams.get("format");

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-xl border border-[#F0E6D2] p-8 text-center">
        <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-12 h-12" />
        </div>
        
        <h1 className="text-3xl font-bold text-[#4E3560] mb-2">Payment Successful</h1>
        <p className="text-zinc-600 mb-8 font-medium">Premium Template Unlocked</p>

        {transactionId.startsWith("DEMO") && (
          <div className="bg-purple-50 text-purple-700 border border-purple-200 rounded-lg p-2 mb-6 text-sm font-bold tracking-widest uppercase">
            DEMO RECEIPT - NO REAL CHARGE
          </div>
        )}

        <div className="bg-zinc-50 rounded-xl p-4 mb-8 text-left space-y-3 border border-zinc-100">
          <div className="flex justify-between items-center text-sm">
            <span className="text-zinc-500">Transaction ID</span>
            <span className="font-mono text-zinc-900 font-medium">{transactionId}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-zinc-500">Order ID</span>
            <span className="font-mono text-zinc-900 font-medium">{orderId}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-zinc-500">Amount Paid</span>
            <span className="font-bold text-green-700">₹{amount}</span>
          </div>
        </div>

        <Link
          href={`/editor/${templateId}${actionParam ? `?autoAction=${actionParam}${formatParam ? `&format=${formatParam}` : ""}` : ""}`}
          className="w-full bg-[#8B1A1A] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#721515] transition-all hover:shadow-lg hover:shadow-red-900/20 flex items-center justify-center gap-2 group"
        >
          Continue Editing <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </Link>

        <button
          onClick={() => window.print()}
          className="mt-4 text-zinc-500 hover:text-zinc-800 font-medium text-sm flex items-center justify-center gap-1 mx-auto"
        >
          <FileText className="w-4 h-4" /> Download Receipt
        </button>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FDFBF7]" />}>
      <SuccessContent />
    </Suspense>
  );
}
