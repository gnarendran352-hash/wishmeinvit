"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/app/ProductCard";

const FILTER_CATS = ["All", "Wedding", "Engagement", "House Warming", "Baby Shower"];

export default function DynamicTrending({ templates }: { templates: any[] }) {
  const [trendFilter, setTrendFilter] = useState("All");

  const showcaseTemplates = templates
    .filter(t => trendFilter === "All" || (typeof t.category === "string" && t.category.includes(trendFilter)))
    .slice(0, 8); // Assuming limit of 8 for trending

  return (
    <section className="py-12 px-5 md:px-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl md:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
            Trending Invitation Templates
          </h2>
          <Link href="/templates" className="hidden md:flex items-center gap-1 text-sm font-semibold" style={{ color: "#ec4899" }}>
            View All Templates <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {/* Filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-5 no-scrollbar" style={{ scrollbarWidth: "none" }}>
          {FILTER_CATS.map(cat => (
            <button key={cat} onClick={() => setTrendFilter(cat)}
              className="flex-shrink-0 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all"
              style={trendFilter === cat
                ? { background: "#ec4899", color: "#fff", border: "1px solid #ec4899" }
                : { background: "#fff", color: "#ec4899", border: "1px solid #ec4899" }}>
              {cat}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {showcaseTemplates.map((tpl, i) => (
            <ProductCard key={tpl.id}
              img={tpl.preview_url || tpl.thumbnail || `/wishmeinvites/tamil-inviites-0${(i % 4) + 1}.jpg`}
              name={tpl.name}
              subtitle={typeof tpl.category === "string" ? tpl.category : tpl.category?.name ?? ""}
              price={tpl.isPremium ? (tpl.currency || "₹") + (tpl.price || "499") : "Free"}
              templateId={tpl.id}
              isPremium={tpl.isPremium}
              canvasJson={tpl.canvasJSON}
            />
          ))}
        </div>
        <div className="text-center mt-8 md:hidden">
          <Link href="/templates" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold"
            style={{ border: "1.5px solid #ec4899", color: "#ec4899" }}>
            View All Templates <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

