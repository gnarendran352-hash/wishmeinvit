"use client";

import { useContext } from "react";
import { PremiumContext } from "../context/PremiumContext";

export function usePremium() {
  const context = useContext(PremiumContext);
  if (context === undefined) {
    throw new Error("usePremium must be used within a PremiumProvider");
  }
  return context;
}
