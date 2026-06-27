"use client";

import React, { createContext, useState, ReactNode } from "react";

export type PaymentStatus = "idle" | "processing" | "success";
export type ExportMode = "free" | "premium" | null;

interface PremiumContextType {
  premiumUnlocked: boolean;
  setPremiumUnlocked: (unlocked: boolean) => void;
  paymentStatus: PaymentStatus;
  setPaymentStatus: (status: PaymentStatus) => void;
  exportMode: ExportMode;
  setExportMode: (mode: ExportMode) => void;
}

export const PremiumContext = createContext<PremiumContextType | undefined>(undefined);

export function PremiumProvider({ children }: { children: ReactNode }) {
  const [premiumUnlocked, setPremiumUnlocked] = useState<boolean>(false);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("idle");
  const [exportMode, setExportMode] = useState<ExportMode>(null);

  return (
    <PremiumContext.Provider
      value={{
        premiumUnlocked,
        setPremiumUnlocked,
        paymentStatus,
        setPaymentStatus,
        exportMode,
        setExportMode,
      }}
    >
      {children}
    </PremiumContext.Provider>
  );
}
