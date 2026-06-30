"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";

export default function ProductCard({ img, name, subtitle, price, templateId, isPremium, propertyId, canvasJson }: {
  img: string; name: string; subtitle: string; price: string; templateId?: string; isPremium?: boolean; propertyId?: string; canvasJson?: any;
}) {
  const [liked, setLiked] = useState(false);
  const [liveImg, setLiveImg] = useState<string | null>(null);

  useEffect(() => {
    if (!canvasJson) return;
    
    // Lazy load fabric to generate thumbnail
    import("fabric").then((fabric) => {
      const c = new fabric.Canvas(document.createElement("canvas"), { width: 1500, height: 2100 });
      let parsed = canvasJson;
      if (typeof parsed === "string") {
        try { parsed = JSON.parse(parsed); } catch {}
      }
      
      // Handle crossOrigin for images
      if (parsed && Array.isArray(parsed.objects)) {
        parsed.objects.forEach((o: any) => {
          if (o.type === "image") o.crossOrigin = "anonymous";
        });
      }
      if (parsed && parsed.backgroundImage) {
        parsed.backgroundImage.crossOrigin = "anonymous";
      }

      c.loadFromJSON(parsed, () => {
        c.renderAll();
        try {
          const dataUrl = c.toDataURL({ format: "jpeg", quality: 0.8, multiplier: 0.25 });
          setLiveImg(dataUrl);
        } catch {
          // CORS fallback
          setLiveImg(null);
        }
        c.dispose();
      });
    });
  }, [canvasJson]);

  const href = templateId ? `/editor/${templateId}` : "/templates";
  return (
    <Link href={href} className="block group">
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
        <div className="relative overflow-hidden" style={{ paddingTop: "125%" }}>
          <img src={liveImg || img} alt={name}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <button
            onClick={(e) => { e.preventDefault(); setLiked(l => !l); }}
            className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform z-10">
            <Heart className={`w-4 h-4 ${liked ? "fill-[#ec4899] text-[#ec4899]" : "text-zinc-400"}`} />
          </button>
          {isPremium ? (
            <div className="absolute top-3 left-3 bg-gradient-to-r from-[#D4AF37] to-[#B8952E] text-white text-[9px] font-bold px-2 py-0.5 rounded-full z-10 flex items-center gap-0.5 shadow">
              👑 Premium
            </div>
          ) : (
            <div className="absolute top-3 left-3 bg-[#ec4899] text-white text-xs font-bold px-2.5 py-1 rounded-full z-10">
              {price}
            </div>
          )}
        </div>
        <div className="p-3">
          <h3 className="font-bold text-[#2b2b2b] text-sm leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-zinc-400 text-xs">{subtitle}</p>
            {propertyId && (
              <span className="text-[9px] font-bold text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded border border-zinc-200">
                {propertyId}
              </span>
            )}
          </div>
          <div className="mt-2 flex md:hidden">
            <span className="text-[10px] text-[#ec4899] font-bold">Customize ➔</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
