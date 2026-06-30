"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

const EXPLORE_CATEGORIES = [
  { label: "Wedding\nInvitation",     img: "/wishmeinvites/tamil-inviites-01.jpg" },
  { label: "House Warming\nInvitation", img: "/wishmeinvites/tamil-inviites-02.jpg" },
  { label: "Baby Shower\nInvitation",  img: "/wishmeinvites/tamil-inviites-03.jpg" },
  { label: "Ear Piercing\nInvitation", img: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=500&q=80" },
  { label: "Sastiaporthi\nInvitation", img: "/wishmeinvites/tamil-inviites-04.jpg" },
  { label: "Birthday\nInvitation",     img: "/wishmeinvites/tamil-inviites-01.jpg" },
  { label: "Engagement\nInvitation",   img: "/wishmeinvites/tamil-inviites-02.jpg" },
  { label: "Birth Announcement\nInvitation", img: "/wishmeinvites/tamil-inviites-03.jpg" },
  { label: "Naming Ceremony\nInvitation",    img: "/wishmeinvites/tamil-inviites-04.jpg" },
  { label: "Half Saree\nInvitation",   img: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=500&q=80" },
  { label: "Arangetram\nInvitation",   img: "/wishmeinvites/tamil-inviites-01.jpg" },
];

export default function DynamicCategories() {
  const categoriesRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-12 px-5 md:px-10" style={{ background: "#fff5f8" }}>
      <div className="max-w-7xl mx-auto">
        <h2 className="text-2xl md:text-3xl font-extrabold mb-6" style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}>
          Explore Categories
        </h2>
        <div className="relative">
          <div ref={categoriesRef}
            className="flex gap-4 overflow-x-auto pb-4 no-scrollbar"
            style={{ scrollbarWidth: "none", scrollBehavior: "smooth" }}>
            {EXPLORE_CATEGORIES.map((cat, i) => (
              <Link key={i} href="/templates"
                className="flex-shrink-0 w-[260px] md:w-[300px] group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 block">
                <div className="relative" style={{ paddingTop: "70%" }}>
                  <img src={cat.img} alt={cat.label.replace("\n", " ")}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0" style={{ background: "linear-gradient(to top,rgba(0,0,0,0.65) 0%,rgba(0,0,0,0.1) 60%,transparent 100%)" }} />
                  <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end justify-between">
                    <h3 className="text-white font-bold text-base leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
                      {cat.label.split("\n").map((line, j) => <span key={j} className="block">{line}</span>)}
                    </h3>
                    <span className="flex items-center gap-1 text-white text-xs font-semibold bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-[#ec4899] transition-colors">
                      Create Now <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <button onClick={() => categoriesRef.current?.scrollBy({ left: -400, behavior: "smooth" })}
            className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-pink-50 transition-colors z-10">
            <ChevronLeft className="w-5 h-5 text-zinc-600" />
          </button>
          <button onClick={() => categoriesRef.current?.scrollBy({ left: 400, behavior: "smooth" })}
            className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg items-center justify-center hover:bg-pink-50 transition-colors z-10">
            <ChevronRight className="w-5 h-5 text-zinc-600" />
          </button>
        </div>
      </div>
    </section>
  );
}
