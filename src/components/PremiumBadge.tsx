import React from "react";
import { Crown } from "lucide-react";

interface Props {
  className?: string;
}

export default function PremiumBadge({ className = "" }: Props) {
  return (
    <div
      className={`absolute top-2 right-2 bg-[#722F37] text-[#D4AF37] text-[10px] font-bold uppercase tracking-widest py-1 px-2.5 rounded-lg flex items-center gap-1.5 shadow-md border border-[#722F37]/20 z-10 ${className}`}
    >
      <Crown className="w-3 h-3 text-[#D4AF37] fill-current" />
      PREMIUM
    </div>
  );
}
