"use client";
import React, { useState } from "react";
import type { PageBlock } from "@/lib/types";

// ── Type cast helpers ──────────────────────────────────────────────────────────
const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === "number" ? v : fallback);
function arr<T>(v: unknown): T[] { return Array.isArray(v) ? (v as T[]) : []; }

// ── Heading level helper — editor stores "h2" string, renderer needs number ───
function parseHeadingLevel(v: unknown): number {
  if (typeof v === "number") return Math.min(6, Math.max(1, v));
  if (typeof v === "string") {
    const n = parseInt(v.replace(/\D/g, ""), 10);
    if (!isNaN(n)) return Math.min(6, Math.max(1, n));
  }
  return 2; // safe default
}

// ── Video helpers ──────────────────────────────────────────────────────────────
function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}
function getVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(\d+)/);
  return m ? m[1] : null;
}

// ── FAQ accordion ─────────────────────────────────────────────────────────────
function FaqBlock({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="divide-y divide-zinc-100 border border-zinc-100 rounded-xl overflow-hidden">
      {items.map((item, i) => (
        <div key={i} className="bg-white">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-zinc-50 transition-colors"
          >
            <span className="font-semibold text-zinc-800 text-base">{item.question}</span>
            <span className="text-pink-500 text-xl flex-shrink-0">{open === i ? "−" : "+"}</span>
          </button>
          {open === i && (
            <div className="px-6 pb-5 text-zinc-600 leading-relaxed text-sm">{item.answer}</div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Single block renderer ─────────────────────────────────────────────────────
function BlockItem({ block }: { block: PageBlock }) {
  const { type, content } = block;

  if (type === "heading") {
    // FIX: parse heading level from both "h2" string AND number
    const level = parseHeadingLevel(content.level);
    const Tag = `h${level}` as React.ElementType;
    const alignClass = content.align === "center" ? "text-center" : content.align === "right" ? "text-right" : "text-left";
    const sizeMap: Record<number, string> = {
      1: "text-4xl md:text-5xl", 2: "text-3xl md:text-4xl", 3: "text-2xl md:text-3xl",
      4: "text-xl md:text-2xl",  5: "text-lg md:text-xl",   6: "text-base md:text-lg",
    };
    return (
      <Tag className={`font-bold text-zinc-900 leading-tight tracking-tight ${sizeMap[level] ?? "text-3xl"} ${alignClass}`}
        style={{ fontFamily: "'Playfair Display', serif" }}>
        {str(content.text)}
      </Tag>
    );
  }

  if (type === "paragraph") {
    const alignClass = content.align === "center" ? "text-center" : content.align === "right" ? "text-right" : "text-left";
    return (
      <p className={`text-zinc-700 leading-relaxed text-lg whitespace-pre-wrap ${alignClass}`}>
        {str(content.text)}
      </p>
    );
  }

  if (type === "image") {
    const url     = str(content.url);
    const alt     = str(content.alt);
    const caption = str(content.caption);
    const width   = str(content.width);
    const height  = str(content.height);
    const style: React.CSSProperties = {};
    if (width)  style.width  = width.endsWith("px") ? width : `${width}px`;
    if (height) style.height = height.endsWith("px") ? height : `${height}px`;
    return (
      <figure className="space-y-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} className="rounded-xl shadow-sm object-cover max-w-full" style={style} />
        {caption && <p className="text-center text-sm text-zinc-400 italic">{caption}</p>}
      </figure>
    );
  }

  if (type === "button") {
    // FIX: read both "style" (PageBuilder) and "variant" (legacy) for backwards-compat
    const variant = str(content.style || content.variant, "primary");
    const variantClass =
      variant === "primary"  ? "bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md hover:shadow-lg" :
      variant === "outline"  ? "border-2 border-pink-500 text-pink-500 hover:bg-pink-50" :
      variant === "danger"   ? "bg-red-500 text-white hover:bg-red-600 shadow-md" :
                               "text-pink-500 hover:underline";
    const sizeClass =
      str(content.size) === "sm" ? "px-4 py-2 text-xs" :
      str(content.size) === "lg" ? "px-8 py-4 text-base" :
                                   "px-6 py-3 text-sm";
    const alignClass = content.align === "center" ? "text-center" : content.align === "right" ? "text-right" : "text-left";
    return (
      <div className={alignClass}>
        <a href={str(content.url)} target={content.openInNewTab ? "_blank" : undefined}
          rel={content.openInNewTab ? "noopener noreferrer" : undefined}
          className={`inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200 ${sizeClass} ${variantClass}`}>
          {str(content.label) || str(content.text)}
        </a>
      </div>
    );
  }

  if (type === "divider") {
    const style = str(content.style, "line");
    if (style === "dots")   return <div className="text-center text-zinc-400 text-xl tracking-widest py-2">• • •</div>;
    if (style === "spacer") return <div style={{ height: num(content.height, 40) }} />;
    return <hr className="border-zinc-200 my-4" />;
  }

  if (type === "video") {
    const url = str(content.url);
    const caption = str(content.caption);
    const ytId = getYouTubeId(url);
    const vimeoId = getVimeoId(url);
    const src = ytId ? `https://www.youtube.com/embed/${ytId}` :
                vimeoId ? `https://player.vimeo.com/video/${vimeoId}` : null;
    if (!src) return <div className="bg-zinc-100 rounded-xl p-8 text-center text-zinc-400 text-sm">Unsupported video URL</div>;
    return (
      <figure className="space-y-2">
        <div className="relative w-full rounded-xl overflow-hidden shadow-md" style={{ paddingTop: "56.25%" }}>
          <iframe src={src} className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen title={caption || "Embedded video"} />
        </div>
        {caption && <p className="text-center text-sm text-zinc-400 italic">{caption}</p>}
      </figure>
    );
  }

  if (type === "gallery") {
    const cols = num(content.columns, 3);
    const gridClass = cols === 2 ? "grid-cols-2" : cols === 3 ? "grid-cols-2 md:grid-cols-3" : "grid-cols-2 md:grid-cols-4";
    return (
      <div className={`grid ${gridClass} gap-3`}>
        {arr<{ url: string; alt?: string }>(content.images).map((img, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={img.url} alt={img.alt ?? ""} className="w-full rounded-xl shadow-sm object-cover aspect-square" />
        ))}
      </div>
    );
  }

  if (type === "faq") {
    const title = str(content.title);
    return (
      <div className="space-y-2">
        {title && <h3 className="text-2xl font-bold text-zinc-900 mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>{title}</h3>}
        <FaqBlock items={arr<{ question: string; answer: string }>(content.items)} />
      </div>
    );
  }

  if (type === "icon-section") {
    const cols = num(content.columns, 3);
    const title = str(content.title);
    const gridClass = cols === 2 ? "grid-cols-1 sm:grid-cols-2" : cols === 4 ? "grid-cols-2 md:grid-cols-4" : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3";
    return (
      <div className="space-y-6">
        {title && <h3 className="text-2xl font-bold text-zinc-900 text-center" style={{ fontFamily: "'Playfair Display', serif" }}>{title}</h3>}
        <div className={`grid ${gridClass} gap-6`}>
          {arr<{ icon?: string; emoji?: string; title: string; description?: string }>(content.items).map((item, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-zinc-100 hover:shadow-md transition-shadow text-center">
              {(item.icon || item.emoji) && <div className="text-4xl mb-3">{item.icon || item.emoji}</div>}
              <h4 className="font-semibold text-zinc-900 mb-2 text-base">{item.title}</h4>
              {item.description && <p className="text-zinc-500 text-sm leading-relaxed">{item.description}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "testimonials") {
    const title = str(content.title);
    return (
      <div className="space-y-6">
        {title && <h3 className="text-2xl font-bold text-zinc-900 text-center" style={{ fontFamily: "'Playfair Display', serif" }}>{title}</h3>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {arr<{ quote: string; author: string; title?: string; avatar?: string }>(content.items).map((item, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-zinc-100 relative">
              <span className="absolute top-4 left-5 text-pink-300 text-5xl leading-none font-serif select-none">&ldquo;</span>
              <p className="text-zinc-700 leading-relaxed pt-6 text-sm italic">{item.quote}</p>
              <div className="mt-4 flex items-center gap-3">
                {item.avatar && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.avatar} alt={item.author} className="w-10 h-10 rounded-full object-cover border-2 border-pink-100" />
                )}
                <div>
                  <p className="font-semibold text-zinc-900 text-sm">{item.author}</p>
                  {item.title && <p className="text-xs text-pink-500">{item.title}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "html") {
    return <div className="prose prose-zinc max-w-none" dangerouslySetInnerHTML={{ __html: str(content.code) }} />;
  }

  return null;
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function BlockRenderer({ blocks }: { blocks: PageBlock[] }) {
  const visible = blocks.filter(b => b.visible).sort((a, b) => a.order - b.order);
  return (
    <div className="space-y-8">
      {visible.map(block => <BlockItem key={block.id} block={block} />)}
    </div>
  );
}
