"use client";
import React, { useEffect, useState, useCallback, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import * as fabric from "fabric";
import {
  collection, query, orderBy, onSnapshot,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import Link from "next/link";
import {
  Loader2, Plus, Search, Trash2, EyeOff, FileImage,
  Tag, BarChart3, Globe, DollarSign,
  Archive, Edit2, Crown, AlertCircle, Check, X, Upload,
  Copy, Eye, ExternalLink, Code, Pencil,
} from "lucide-react";

import {
  getAllTemplatesAdmin, setTemplateStatus, deleteTemplate,
  createTemplate, updateTemplate, updateTemplatePricing,
  importBuiltinTemplate,
} from "@/lib/adminFirestore";

import type { FirestoreTemplate, TemplateStatus } from "@/lib/adminTypes";
import { uploadBase64ToSupabase } from "@/lib/supabaseStorage";
import { TEMPLATES } from "@/lib/templates";
import { getAllCategories } from "@/lib/adminFirestore";
import type { FirestoreCategory } from "@/lib/adminTypes";
import { parsePptxToFabricJSON } from "@/lib/pptxParser";
import type { PptxExtractResult } from "@/lib/pptxParser";
import { processTemplateJSON, processZipTemplate, rescaleToCanvas } from "@/lib/templateProcessor";
import type { ProcessResult, WeddingField } from "@/lib/templateProcessor";
// NEW: Universal converter â€” PPTX/SVG/JSON/Image â†’ fully editable Fabric.js JSON
import { convertToFabricJSON } from "@/lib/converters";
// NEW: PPTX side-by-side comparison panel
import dynamic from "next/dynamic";
const PPTXComparisonPanel = dynamic(
  () => import("@/components/admin/PPTXComparisonPanel"),
  { ssr: false, loading: () => <div className="mt-4 h-40 bg-zinc-50 rounded-2xl animate-pulse" /> }
);


/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ Status styles ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ */
const STATUS_STYLE: Record<string, string> = {
  published: "bg-emerald-100 text-emerald-700 border-emerald-200",
  draft:     "bg-amber-100  text-amber-700  border-amber-200",
  hidden:    "bg-zinc-100   text-zinc-600   border-zinc-200",
  archived:  "bg-red-100    text-red-600    border-red-200",
  // fallback for any unknown/undefined status
  unknown:   "bg-zinc-100   text-zinc-400   border-zinc-200",
};
const statusStyle = (s: string | undefined) =>
  STATUS_STYLE[s ?? "unknown"] ?? STATUS_STYLE["unknown"];

import { AdminSidebar } from "../AdminDashboard";

/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚Â
   SMART COMPRESSOR
ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚Â */
async function smartCompressImage(file: File | string, maxKB: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const load = (src: string) => {
      const img = new Image();
      img.onload = () => {
        const passes: [number, number][] = [
          [800, 0.88], [600, 0.82], [480, 0.75], [360, 0.68], [280, 0.60], [200, 0.52],
        ];
        const tryPass = (idx: number) => {
          if (idx >= passes.length) {
            const c = document.createElement("canvas");
            c.width = 150; c.height = Math.round(150 * img.height / img.width);
            const ctx = c.getContext("2d")!;
            // ÃƒÂ¢Ã…â€œÃ¢â‚¬Â¦ Fill white FIRST ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â JPEG has no alpha channel; transparent pixels ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ BLACK without this
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/jpeg", 0.5));
            return;
          }
          const [maxPx, q] = passes[idx];
          const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          const ctx = c.getContext("2d")!;
          // ÃƒÂ¢Ã…â€œÃ¢â‚¬Â¦ Fill white FIRST ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â prevents transparent PNG areas from becoming black in JPEG
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const result = c.toDataURL("image/jpeg", q);
          if (Math.round(result.length / 1024) <= maxKB) resolve(result);
          else tryPass(idx + 1);
        };
        tryPass(0);
      };
      img.onerror = reject;
      img.src = src;
    };
    if (typeof file === "string") { load(file); return; }
    const reader = new FileReader();
    reader.onload = e => load(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* PNG compressor â€” preserves alpha channel (transparency).
   MUST be used for overlay/decoration images â€” JPEG turns transparent areas BLACK. */
async function smartCompressPNG(file: File | string, maxKB: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const load = (src: string) => {
      const img = new Image();
      img.onload = () => {
        // Try progressively smaller sizes until it fits
        const sizes = [1200, 900, 700, 500, 380, 260, 180];
        const trySize = (idx: number) => {
          const maxPx = sizes[idx] ?? 140;
          const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          const ctx = c.getContext("2d")!;
          ctx.clearRect(0, 0, w, h); // preserve transparency
          ctx.drawImage(img, 0, 0, w, h);
          const result = c.toDataURL("image/png"); // PNG keeps alpha!
          if (Math.round(result.length / 1024) <= maxKB || idx >= sizes.length - 1) {
            resolve(result);
          } else {
            trySize(idx + 1);
          }
        };
        trySize(0);
      };
      img.onerror = reject;
      img.src = src;
    };
    if (typeof file === "string") { load(file); return; }
    const reader = new FileReader();
    reader.onload = e => load(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}


/* Build a Fabric.js v6 canvas JSON from a base64 image.
   isOverlay = true  ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ PNG placed as selectable decoration on white canvas (background stays changeable)
   isOverlay = false ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ image fills canvas as locked background */
async function buildCanvasJSON(base64: string, cw: number, ch: number, isOverlay = false): Promise<string> {
  const { iw, ih } = await new Promise<{ iw: number; ih: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ iw: img.naturalWidth || cw, ih: img.naturalHeight || ch });
    img.onerror = () => resolve({ iw: cw, ih: ch });
    img.src = base64;
  });

  // â”€â”€ 11 smart text zones added to EVERY template (both modes) â”€â”€
  const zone = (
    name: string, text: string, topPct: number,
    o: { fs?: number; ff?: string; fill?: string; fw?: string; fi?: string; cs?: number } = {}
  ) => ({
    type: "textbox", version: "6.0.0", name,
    left: 60, top: Math.round(ch * topPct), width: cw - 120,
    text,
    fontSize:    o.fs   ?? 48,
    fontFamily:  o.ff   ?? "Cormorant Garamond",
    fill:        o.fill ?? "#2C2C2C",
    fontWeight:  o.fw   ?? "normal",
    fontStyle:   o.fi   ?? "normal",
    charSpacing: o.cs   ?? 0,
    textAlign: "center", lineHeight: 1.3,
    editable: true, selectable: true, evented: true,
  });

  const textZones = [
    zone("heading",            "âœ¦  WEDDING INVITATION  âœ¦",   0.04, { fs: 34, ff: "Cinzel",           fill: "#D4AF37", fw: "bold", cs: 80 }),
    zone("parent_names",       "Together With Their Families", 0.26, { fs: 28,                         fill: "#5C3A1E", fi: "italic" }),
    zone("invitation_message", "cordially invite you to celebrate the marriage of", 0.31, { fs: 24, fill: "#7A5C3C", fi: "italic" }),
    zone("bride_name",         "Bride Name",                  0.37, { fs: 96, ff: "Great Vibes",      fill: "#722F37" }),
    zone("ampersand",          "&",                           0.50, { fs: 72, ff: "Cinzel",           fill: "#D4AF37", fw: "bold" }),
    zone("groom_name",         "Groom Name",                  0.57, { fs: 96, ff: "Great Vibes",      fill: "#722F37" }),
    zone("wedding_date",       "Day, Month DD, YYYY",          0.68, { fs: 52, ff: "Cinzel",           fill: "#722F37", fw: "bold", cs: 30 }),
    zone("day_time",           "Monday  Â·  7:00 PM Onwards",  0.74, { fs: 30, ff: "Cinzel",           fill: "#5C3A1E", cs: 40 }),
    zone("venue_name",         "Venue Name",                  0.80, { fs: 46,                         fill: "#722F37", fw: "bold" }),
    zone("venue_address",      "Venue Address, City",          0.86, { fs: 28,                         fill: "#7A5C3C", fi: "italic" }),
    zone("rsvp_note",          "Kindly RSVP by Date",          0.91, { fs: 24,                         fill: "#5C3A1E", fi: "italic" }),
  ];

  // Image object â€” always locked (non-interactive in editor)
  const imgObj = {
    type: "image", version: "6.0.0",
    originX: "left", originY: "top",
    left: 0, top: 0, width: iw, height: ih,
    scaleX: cw / iw, scaleY: ch / ih,
    opacity: 1, visible: true,
    src: base64, crossOrigin: "anonymous",
    selectable: false, evented: false,
    hasControls: false, hasBorders: false,
    lockMovementX: true, lockMovementY: true,
    // MODE A: "background" (bottom layer) â€” full design image
    // MODE B: "decorative-frame" (top layer) â€” transparent PNG frame
    name: isOverlay ? "decorative-frame" : "background",
  };

  return JSON.stringify({
    version: "6.0.0", width: cw, height: ch,
    // Frame mode â†’ cream BG visible behind frame (user changes in editor BG tab)
    // Background mode â†’ white (image covers it anyway)
    background: isOverlay ? "#FDF6EC" : "#FFFFFF",
    // Frame: text zones middle, frame on TOP
    // Background: image at bottom, text zones on top
    objects: isOverlay ? [...textZones, imgObj] : [imgObj, ...textZones],
  });
}


/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚Â
   ADD TEMPLATE MODAL
ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚Â */
function AddTemplateModal({
  onClose, onSaved, uid, categories,
}: {
  onClose: () => void;
  onSaved: (tpl: FirestoreTemplate) => void;
  uid: string;
  categories: FirestoreCategory[];
}) {
  const [tab,         setTab]         = useState<"image"|"upload">("upload");
  const [name,        setName]        = useState("");
  const [category,    setCategory]    = useState("wedding");
  const [tags,        setTags]        = useState("");
  const [status,      setStatus]      = useState<TemplateStatus>("draft");
  const [isPremium,   setIsPremium]   = useState(false);
  const [price,       setPrice]       = useState("0");
  const [currency,    setCurrency]    = useState("INR");
  // Image tab
  const [imgFile,     setImgFile]     = useState<File | null>(null);
  const [imgPreview,  setImgPreview]  = useState("");
  const [isOverlay,   setIsOverlay]   = useState(false);
  // Unified upload tab
  const [uploadType,     setUploadType]     = useState<null|"json"|"pptx"|"zip">(null);
  const [uploadFile,     setUploadFile]     = useState<File | null>(null);
  const [jsonData,       setJsonData]       = useState<Record<string,unknown> | null>(null);
  const [jsonProcessed,  setJsonProcessed]  = useState<ProcessResult | null>(null);
  const [jsonProcessing, setJsonProcessing] = useState(false);
  const [pptxResult,     setPptxResult]     = useState<PptxExtractResult | null>(null);
  const [pptxTransparentBg, setPptxTransparentBg] = useState(false); // "Force transparent background" toggle

  // Shared thumbnail
  const [thumbFile,   setThumbFile]   = useState<File | null>(null);
  const [thumbPreview,setThumbPreview]= useState("");
  const [saving,      setSaving]      = useState(false);
  const [progress,    setProgress]    = useState("");
  const [error,       setError]       = useState("");

  const imgRef    = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const thumbRef  = useRef<HTMLInputElement>(null);

  const CW = 1500, CH = 2100;

  const handleImgPick = (f: File) => {
    setImgFile(f);
    const reader = new FileReader();
    reader.onload = e => setImgPreview(e.target?.result as string);
    reader.readAsDataURL(f);
    if (!name) setName(f.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
  };

  const handleThumbPick = (f: File) => {
    setThumbFile(f);
    const reader = new FileReader();
    reader.onload = e => setThumbPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  };

  // JSON handler â€” no premature validation, processTemplateJSON handles all formats
  const handleJsonPick = async (f: File) => {
    setJsonProcessing(true); setJsonData(null); setJsonProcessed(null); setError("");
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        let raw: Record<string, unknown>;
        try { raw = JSON.parse(ev.target?.result as string) as Record<string, unknown>; }
        catch { setError("Could not parse file as JSON. Make sure it is a valid .json file."); setJsonProcessing(false); return; }
        const result = await processTemplateJSON(raw);
        if (result.errors.length > 0) { setError(result.errors[0]); setJsonProcessing(false); return; }
        setJsonData(result.json); setJsonProcessed(result);
        if (!name && (raw.name as string)) setName(raw.name as string);
      } catch (e) { setError(e instanceof Error ? e.message : "Failed to process JSON."); }
      finally { setJsonProcessing(false); }
    };
    reader.readAsText(f);
  };

  // PPTX handler â€” parse then run through processTemplateJSON for weddingFields + font fixes
  const handlePptxPick = async (f: File) => {
    setJsonProcessing(true); setPptxResult(null); setJsonData(null); setJsonProcessed(null); setError("");
    try {
      const buffer = await f.arrayBuffer();
      const result = await parsePptxToFabricJSON(buffer);
      setPptxResult(result);

      // Apply transparent background override BEFORE processTemplateJSON
      // so all downstream steps (thumbnail, save) see the transparent canvas
      const canvasForProcess = { ...(result.canvasJSON as unknown as Record<string, unknown>) };
      
      if (typeof canvasForProcess.width === "number" && typeof canvasForProcess.height === "number") {
        if (canvasForProcess.width !== 1500 || canvasForProcess.height !== 2100) {
          canvasForProcess.objects = rescaleToCanvas(
            canvasForProcess.objects as any,
            canvasForProcess.width,
            canvasForProcess.height,
            1500,
            2100
          );
          canvasForProcess.width = 1500;
          canvasForProcess.height = 2100;
        }
      }

      if (pptxTransparentBg) {
        canvasForProcess.background = "";
        canvasForProcess.backgroundColor = "";
      }

      // Run through processTemplateJSON to detect wedding fields and fix fonts
      const processed = await processTemplateJSON(canvasForProcess);
      setJsonData(processed.json);
      setJsonProcessed(processed);
      if (!name && f.name) setName(f.name.replace(/\.pptx?$/i, "").replace(/[-_]/g, " "));
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to parse PPTX. Make sure it is a valid .pptx file."); }
    finally { setJsonProcessing(false); }
  };



  // ZIP handler
  const handleZipPick = async (f: File) => {
    setJsonProcessing(true); setJsonData(null); setJsonProcessed(null); setError("");
    try {
      const buffer = await f.arrayBuffer();
      const result = await processZipTemplate(buffer);
      if (result.errors.length > 0) { setError(result.errors[0]); setJsonProcessing(false); return; }
      setJsonData(result.json); setJsonProcessed(result);
      if (!name && result.templateName) setName(result.templateName);
      else if (!name && f.name) setName(f.name.replace(/\.zip$/i, "").replace(/[-_]/g, " "));
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to process ZIP file."); }
    finally { setJsonProcessing(false); }
  };

  const handleUnifiedDrop = async (f: File) => {
    // Clear all previous results immediately so stale data is never shown while the new file loads
    setJsonData(null);
    setJsonProcessed(null);
    setPptxResult(null);
    setError("");
    const ext = (f.name.split(".").pop() ?? "").toLowerCase();
    setUploadFile(f); setUploadType(null);
    if (ext === "json") {
      setUploadType("json"); await handleJsonPick(f);
    } else if (ext === "pptx" || ext === "ppt") {
      setUploadType("pptx"); await handlePptxPick(f);
    } else if (ext === "zip") {
      setUploadType("zip"); await handleZipPick(f);
    } else if (/^(png|jpg|jpeg|webp|gif)$/.test(ext)) {
      setUploadType(null); setTab("image"); handleImgPick(f);
    } else if (ext === "svg") {
      // SVG â†’ image tab with overlay auto-enabled (SVGs are typically transparent decorations)
      setUploadType(null); setTab("image"); setIsOverlay(true); handleImgPick(f);
    } else {
      setError(`Unsupported file type ".${ext}". Drop a .json, .pptx, .svg, or .zip file.`);
    }
    // Reset the input value so re-selecting the same file still fires onChange
    if (uploadRef.current) uploadRef.current.value = "";
  };

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     enforceFirestoreLimit
     Firestore max document = 1,048,576 bytes.
     canvasJSON + thumbnail + metadata must all fit.
     Target: canvasJSON < 900KB.

     Strategy (multi-tier):
       1. Compress raster images to 500px / 60% quality
       2. Compress to 300px / 45% quality
       3. Strip any remaining image > 100KB
     SVG data URLs are always preserved (they're inherently tiny).
     Returns "" if still too large so callers can show a clear error.
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const MAX_CANVAS_BYTES = 900_000;

  const recompressDataUrl = (src: string, maxPx: number, q: number): Promise<string> =>
    new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width || 1, img.height || 1));
        const c = document.createElement("canvas");
        c.width  = Math.round((img.width  || maxPx) * scale);
        c.height = Math.round((img.height || maxPx) * scale);
        const ctx = c.getContext("2d", { alpha: true })!;
        // âœ… TRANSPARENT background â€” preserves alpha from PNG/WebP images.
        // Previously used fillStyle="#FFFFFF" + fillRect which destroyed transparency,
        // causing all decorative elements to appear with white backgrounds.
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        // âœ… WebP: supports alpha channel (unlike JPEG) AND compresses well.
        // Falls back to PNG if WebP not supported (rare in modern browsers).
        const webp = c.toDataURL("image/webp", q);
        resolve(webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/png"));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });

  const enforceFirestoreLimit = async (
    canvasJSONStr: string,
    onProgress: (msg: string) => void
  ): Promise<string> => {
    if (canvasJSONStr.length <= MAX_CANVAS_BYTES) return canvasJSONStr;

    const compress = async (maxPx: number, q: number, label: string): Promise<string> => {
      onProgress(`Canvas ${Math.round(canvasJSONStr.length / 1024)}KB â€” ${label}...`);
      let parsed: { objects?: Record<string, unknown>[] } & Record<string, unknown>;
      try { parsed = JSON.parse(canvasJSONStr); } catch { return ""; }
      const objs = Array.isArray(parsed.objects) ? parsed.objects : [];
      const recompressed = await Promise.all(objs.map(async (obj) => {
        const src = obj.src as string | undefined;
        if (obj.type !== "image" || !src || !src.startsWith("data:")) return obj;
        if (src.startsWith("data:image/svg")) return obj; // keep SVG as-is
        if (src.length < 30_000) return obj; // already small (<~22KB) â€” skip
        return { ...obj, src: await recompressDataUrl(src, maxPx, q) };
      }));
      return JSON.stringify({ ...parsed, objects: recompressed });
    };

    // Tier 1
    let result = await compress(500, 0.60, "compressing images (pass 1)");
    if (result.length <= MAX_CANVAS_BYTES) return result;

    // Tier 2
    result = await compress(300, 0.45, "compressing images (pass 2)");
    if (result.length <= MAX_CANVAS_BYTES) return result;

    // Tier 3 â€” compress to 150px at 0.35 quality
    result = await compress(150, 0.35, "compressing images (pass 3)");
    if (result.length <= MAX_CANVAS_BYTES) return result;

    // Tier 4: Upload large assets to Supabase to bypass Firestore limits entirely
    onProgress("Offloading large assets to Supabase...");
    try {
      let parsed = JSON.parse(result);
      const objs = Array.isArray(parsed.objects) ? parsed.objects : [];
      const tmpId = "admin_" + Date.now();
      let imgCount = 0;
      
      const recompressed = await Promise.all(objs.map(async (obj: any) => {
        const src = obj.src as string | undefined;
        if (obj.type !== "image" || !src || !src.startsWith("data:")) return obj;
        if (src.startsWith("data:image/svg")) return obj;
        if (src.length < 50_000) return obj; // Keep small images inline to save requests
        
        imgCount++;
        const path = `templates/${tmpId}/assets/img_${imgCount}.png`;
        try {
          const publicUrl = await uploadBase64ToSupabase(path, src);
          return { ...obj, src: publicUrl, crossOrigin: "anonymous" };
        } catch (e) {
          console.error("Failed to upload to Supabase", e);
          return obj;
        }
      }));
      
      const finalResult = JSON.stringify({ ...parsed, objects: recompressed });
      if (finalResult.length <= MAX_CANVAS_BYTES) return finalResult;
    } catch (e) {
      console.error("Failed Supabase offload", e);
    }

    return ""; // caller must show error
  };

  const handleSave = async () => {

    if (!name.trim()) { setError("Template name is required."); return; }
    setSaving(true); setError(""); setProgress("");

    // Helper: read a File as a data URL
    const readAsDataUrl = (file: File): Promise<string> =>
      new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = e => resolve(e.target?.result as string);
        r.onerror = reject;
        r.readAsDataURL(file);
      });

    // Helper: render any data URL to a small JPEG thumbnail (works for SVG too)
    const renderThumb = (dataUrl: string, maxPx: number): Promise<string> =>
      new Promise(resolve => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxPx / Math.max(img.width || 1, img.height || 1));
          const c = document.createElement("canvas");
          c.width  = Math.round((img.width  || maxPx) * scale);
          c.height = Math.round((img.height || maxPx) * scale);
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      });

    try {
      if (tab === "image") {
        if (!imgFile) { setError("Please upload an image."); setSaving(false); return; }
        const isSvg = imgFile.name.toLowerCase().endsWith(".svg") || imgFile.type === "image/svg+xml";
        setProgress(isSvg ? "Processing SVG..." : "Compressing image...");

        // SVG: store as data URL directly â€” do NOT convert to JPEG (loses vector + transparency)
        // PNG/JPG/WEBP: compress via canvas
        const canvasImg = isSvg
          ? await readAsDataUrl(imgFile)
          : isOverlay
            ? await smartCompressPNG(imgFile, 700)
            : await smartCompressImage(imgFile, 700);

        const thumb = thumbFile
          ? await smartCompressImage(thumbFile, 80)
          : await renderThumb(canvasImg, 80);

        setProgress("Building canvas...");
        let canvasJSONStr = await buildCanvasJSON(canvasImg, CW, CH, isOverlay);
        canvasJSONStr = await enforceFirestoreLimit(canvasJSONStr, setProgress);
        if (!canvasJSONStr) { setError("Template image is too large even after compression. Please use a smaller file (<500KB)."); setSaving(false); return; }
        setProgress("Saving to Firestore...");
        const tplData = { name: name.trim(), category, canvasJSON: canvasJSONStr, thumbnailBase64: thumb,
          canvasWidth: CW, canvasHeight: CH, status, isPremium, price: parseFloat(price) || 0, currency,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean) };
        const id = await createTemplate(tplData, uid);
        onSaved({ id, ...tplData, usageCount: 0, viewCount: 0, createdAt: null, updatedAt: null });
      } else if (tab === "upload") {
        if (!jsonData) { setError("Please upload a template file first."); setSaving(false); return; }
        setProgress("Compressing thumbnail...");
        // Thumbnail is optional â€” auto-generate from canvas JSON if not provided using Fabric
        const thumb = thumbFile ? await smartCompressImage(thumbFile, 80) : "";
        
        const cW = (jsonData.width as number) || CW;
        const cH = (jsonData.height as number) || CH;
        let canvasJSONStr = JSON.stringify(jsonData);
        canvasJSONStr = await enforceFirestoreLimit(canvasJSONStr, setProgress);
        if (!canvasJSONStr) {
          setError(`Canvas data is too large even after compression. Remove large embedded images and try again.`);
          setSaving(false); return;
        }

        let finalThumb = thumb;
        if (!finalThumb && canvasJSONStr) {
          setProgress("Generating preview thumbnail...");
          try {
            const cv = document.createElement("canvas");
            cv.width = 300;
            const scale = 300 / cW;
            cv.height = Math.round(cH * scale);
            const canvas = new fabric.StaticCanvas(cv, { width: cv.width, height: cv.height, renderOnAddRemove: false });
            
            const parsed = JSON.parse(canvasJSONStr);
            if (parsed.background) canvas.backgroundColor = parsed.background;
            
            await canvas.loadFromJSON(parsed);
            
            // Fabric overrides dimensions when loading JSON, so we enforce our scaled dimensions:
            canvas.setDimensions({ width: cv.width, height: cv.height });
            canvas.setZoom(scale);
            canvas.renderAll();
            
            finalThumb = canvas.toDataURL({ format: "jpeg", quality: 0.82, multiplier: 1 });
            canvas.dispose();
          } catch (e) {
            console.error("Auto-thumbnail failed", e);
          }
        }

        if (!finalThumb) { setError("Failed to generate thumbnail."); setSaving(false); return; }

        setProgress("Saving to Firestore...");
        const tplData = { name: name.trim(), category, canvasJSON: canvasJSONStr, thumbnailBase64: finalThumb,
          canvasWidth: cW, canvasHeight: cH, status, isPremium, price: parseFloat(price) || 0, currency,
          tags: tags.split(",").map(t => t.trim()).filter(Boolean) };
        const id = await createTemplate(tplData, uid);
        onSaved({ id, ...tplData, usageCount: 0, viewCount: 0, createdAt: null, updatedAt: null });
      }

    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save template.");
    } finally { setSaving(false); setProgress(""); }
  };

  // File type badge
  const typeBadge = uploadType === "json" ? { label: "JSON", color: "bg-blue-100 text-blue-700" }
    : uploadType === "pptx" ? { label: "PPTX", color: "bg-purple-100 text-purple-700" }
    : uploadType === "zip"  ? { label: "ZIP",  color: "bg-amber-100 text-amber-700" }
    : null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl my-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100">
          <div>
            <h2 className="text-xl font-extrabold text-[#1a0a0c]">Add New Template</h2>
            <p className="text-zinc-500 text-sm mt-0.5">Upload JSON, PPTX, ZIP or an image</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-zinc-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-100">
          {([
            { id: "upload", icon: <Upload className="w-4 h-4" />, label: "Smart Import" },
            { id: "image",  icon: <FileImage className="w-4 h-4" />, label: "Image Only" },
          ] as { id: "upload"|"image"; icon: React.ReactNode; label: string }[]).map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); setError(""); }}
              className={`flex-1 flex flex-col items-center gap-1 py-3 text-xs font-bold transition-all border-b-2 ${
                tab === t.id
                  ? "text-[#722F37] border-[#722F37] bg-rose-50/40"
                  : "text-zinc-400 border-transparent hover:text-zinc-600 hover:bg-zinc-50"
              }`}>
              {t.icon}<span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="p-6 flex flex-col gap-5 max-h-[72vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
            </div>
          )}

          {/* SMART IMPORT TAB */}
          {tab === "upload" && (
            <div className="flex flex-col gap-4">
              {/* Info banner */}
              <div className="p-3.5 bg-gradient-to-r from-[#722F37]/5 to-blue-50 border border-[#722F37]/15 rounded-2xl">
                <p className="text-xs font-black text-zinc-700 uppercase tracking-wider mb-1.5">Supported Formats</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { ext: ".json", desc: "Fabric.js canvas or PPTX text-extraction", color: "bg-blue-100 text-blue-700" },
                    { ext: ".pptx", desc: "PowerPoint template", color: "bg-purple-100 text-purple-700" },
                    { ext: ".zip",  desc: "template.json + assets/ folder", color: "bg-amber-100 text-amber-700" },
                  ].map(f => (
                    <span key={f.ext} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${f.color}`}>
                      <span className="font-extrabold">{f.ext}</span>
                      <span className="opacity-70">{f.desc}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Unified drop zone */}
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Template File *</label>
                <div
                  onClick={() => uploadRef.current?.click()}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleUnifiedDrop(f); }}
                  onDragOver={e => e.preventDefault()}
                  className={`min-h-32 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all px-6 py-6 text-center ${
                    jsonProcessing ? "border-blue-300 bg-blue-50" :
                    jsonData       ? "border-emerald-400 bg-emerald-50" :
                    "border-zinc-200 hover:border-[#722F37]/40 hover:bg-rose-50/20"
                  }`}>
                  {jsonProcessing ? (
                    <><Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                      <p className="text-sm font-bold text-blue-600">Processing {uploadType?.toUpperCase() ?? "file"}...</p>
                      <p className="text-xs text-blue-400">Mapping fonts, compressing images, converting layout</p></>
                  ) : jsonData ? (
                    <>
                      <div className="flex items-center gap-2">
                        <Check className="w-8 h-8 text-emerald-500" />
                        {typeBadge && <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${typeBadge.color}`}>{typeBadge.label}</span>}
                      </div>
                      <p className="text-sm font-bold text-emerald-700">{uploadFile?.name}</p>
                      <p className="text-[10px] text-emerald-600">
                        {jsonProcessed?.textCount ?? 0} text layers &bull;{" "}
                        {(jsonProcessed as any)?.shapeCount > 0 && <>{(jsonProcessed as any).shapeCount} shapes &bull; </>}
                        {jsonProcessed?.imageCount ?? 0} images &bull; {String((jsonData.width as number) || 1080)}&times;{String((jsonData.height as number) || 1920)}px
                      </p>

                      {pptxResult && (
                        <div className="mt-1 flex flex-col gap-0.5">
                          <p className="text-[10px] text-purple-600">
                            Slide 1 of {pptxResult.slideCount} &bull; {pptxResult.slideWidthPx}Ã—{pptxResult.slideHeightPx}px canvas
                          </p>
                          {(pptxResult as any).fontsUsed?.length > 0 && (
                            <p className="text-[10px] text-indigo-600">
                              ðŸ”¤ Fonts: {((pptxResult as any).fontsUsed as string[]).join(", ")}
                            </p>
                          )}
                          {(pptxResult as any).errors?.length > 0 && (
                            <p className="text-[10px] text-red-600">
                              âš ï¸ {(pptxResult as any).errors.length} extraction error(s)
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <Upload className="w-9 h-9 text-zinc-300" />
                      <p className="text-sm text-zinc-500 font-medium">Drop your template file here</p>
                      <p className="text-xs text-zinc-300">.json &nbsp; .pptx &nbsp; .svg &nbsp; .zip</p>
                    </>
                  )}
                  <input ref={uploadRef} type="file" accept=".json,.pptx,.ppt,.zip,.svg,application/json,application/zip,image/svg+xml" className="hidden"
                    onChange={e => e.target.files?.[0] && handleUnifiedDrop(e.target.files[0])} />
                </div>

                {/* Processing results */}
                {jsonProcessed && (
                  <div className="mt-2 flex flex-col gap-1.5">
                    {jsonProcessed.converted && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[10px] text-emerald-800">
                        <p className="font-bold mb-0.5">âœ… Auto-converted from PowerPoint text-extraction format</p>
                        <p>Text blocks laid out as a 1500Ã—2100 wedding invitation canvas.</p>
                      </div>
                    )}
                    {jsonProcessed.fontsFixed.length > 0 && (
                      <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl text-[10px] text-amber-700">
                        <p className="font-bold mb-0.5">âœ… Fonts mapped to Google Fonts:</p>
                        {jsonProcessed.fontsFixed.map(f => <span key={f} className="inline-block bg-amber-100 rounded px-1.5 py-0.5 mr-1 mb-0.5">{f}</span>)}
                      </div>
                    )}
                    {jsonProcessed.imagesCompressed > 0 && (
                      <p className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-2.5 py-2">
                        âœ… {jsonProcessed.imagesCompressed} image(s) compressed to fit Firestore 1MB limit
                      </p>
                    )}
                    {jsonProcessed.warnings.map((w, i) => (
                      <p key={i} className="text-[10px] text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-2.5 py-2">âš ï¸ {w}</p>
                    ))}
                    {/* PPTX v3: errors */}
                    {pptxResult && (pptxResult as any).errors?.length > 0 && (
                      <div className="p-2.5 bg-red-50 border border-red-100 rounded-xl text-[10px] text-red-700">
                        <p className="font-bold mb-0.5">âŒ Extraction Errors:</p>
                        {((pptxResult as any).errors as string[]).map((e, i) => (
                          <p key={i} className="mb-0.5">â€¢ {e}</p>
                        ))}
                      </div>
                    )}
                    {/* PPTX v3: fonts used */}
                    {pptxResult && (pptxResult as any).fontsUsed?.length > 0 && (
                      <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl text-[10px] text-indigo-700">
                        <p className="font-bold mb-0.5">ðŸ”¤ Fonts loaded from Google Fonts:</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {((pptxResult as any).fontsUsed as string[]).map(f => (
                            <span key={f} className="inline-block bg-indigo-100 rounded px-1.5 py-0.5 font-semibold">{f}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* PPTX QA checklist */}
                    {pptxResult && (
                      <div className="p-2.5 bg-zinc-50 border border-zinc-100 rounded-xl text-[10px] text-zinc-700">
                        <p className="font-bold mb-1 text-zinc-800">ðŸ“ Layout QA Checklist:</p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                          <span>{pptxResult.imageCount > 0 ? "âœ…" : "âš ï¸"} {pptxResult.imageCount} image(s) extracted</span>
                          <span>{pptxResult.textCount > 0 ? "âœ…" : "âš ï¸"} {pptxResult.textCount} text layer(s)</span>
                          <span>âœ… Slide: {(pptxResult as any).slideWidthPx}Ã—{(pptxResult as any).slideHeightPx}px</span>
                          <span>{(pptxResult as any).shapeCount > 0 ? "âœ…" : "â€”"} {(pptxResult as any).shapeCount ?? 0} shape(s)</span>
                          <span>{(pptxResult as any).errors?.length === 0 ? "âœ…" : "âš ï¸"} No extraction errors</span>
                          <span>âœ… Fonts pre-loaded</span>
                        </div>
                        <p className="mt-1.5 text-zinc-400 text-[9px]">Preview in editor to verify positions, fonts, and transparency before publishing.</p>
                      </div>
                    )}
                    {/* PPTX: Transparent Background toggle */}
                    {pptxResult && uploadType === "pptx" && uploadFile && (
                      <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-[10px]">
                        <p className="font-bold text-blue-700 mb-2 flex items-center gap-1.5">
                          <span>ðŸŽ¨</span> Background Options
                        </p>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-blue-800 font-semibold">Transparent Background</p>
                            <p className="text-blue-500 mt-0.5">
                              {pptxTransparentBg
                                ? "Canvas will have no background fill (transparent)"
                                : `Detected: ${(jsonData?.background as string) || "#FFFFFF"}`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const next = !pptxTransparentBg;
                              setPptxTransparentBg(next);
                              // Re-parse with new setting immediately
                              if (uploadFile) {
                                setJsonProcessing(true);
                                try {
                                  const buffer = await uploadFile.arrayBuffer();
                                  const result = await parsePptxToFabricJSON(buffer);
                                  setPptxResult(result);
                                  const canvasForProcess = { ...(result.canvasJSON as unknown as Record<string, unknown>) };
                                  if (typeof canvasForProcess.width === "number" && typeof canvasForProcess.height === "number") {
                                    if (canvasForProcess.width !== 1500 || canvasForProcess.height !== 2100) {
                                      canvasForProcess.objects = rescaleToCanvas(
                                        canvasForProcess.objects as any,
                                        canvasForProcess.width,
                                        canvasForProcess.height,
                                        1500,
                                        2100
                                      );
                                      canvasForProcess.width = 1500;
                                      canvasForProcess.height = 2100;
                                    }
                                  }
                                  if (next) { canvasForProcess.background = ""; canvasForProcess.backgroundColor = ""; }
                                  const processed = await processTemplateJSON(canvasForProcess);
                                  setJsonData(processed.json);
                                  setJsonProcessed(processed);
                                } catch (e) { setError(e instanceof Error ? e.message : "Failed to re-parse PPTX."); }
                                finally { setJsonProcessing(false); }
                              }
                            }}
                            className={`relative w-11 h-6 rounded-full transition-all duration-200 flex-shrink-0 focus:outline-none ${
                              pptxTransparentBg ? "bg-blue-600" : "bg-zinc-300"
                            }`}
                          >
                            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                              pptxTransparentBg ? "translate-x-5" : "translate-x-0"
                            }`} />
                          </button>
                        </div>
                      </div>
                    )}

                    {jsonProcessed.weddingFields && jsonProcessed.weddingFields.length > 0 && (
                      <div className="p-2.5 bg-pink-50 border border-pink-100 rounded-xl text-[10px]">
                        <p className="font-bold text-pink-700 mb-1.5">ðŸ’ Detected Wedding Fields:</p>
                        <div className="flex flex-wrap gap-1">
                          {(jsonProcessed.weddingFields as WeddingField[]).map(f => (
                            <span key={f.key} className="bg-white border border-pink-200 rounded-lg px-2 py-0.5 text-pink-600 font-semibold">
                              {f.label}: <span className="font-normal text-zinc-600">{f.value.slice(0, 24)}{f.value.length > 24 ? "â€¦" : ""}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                )}
              </div>

              {/* â”€â”€ PPTX Full-Fidelity Comparison Panel â”€â”€ */}
              {pptxResult && !jsonProcessing && (
                <PPTXComparisonPanel
                  canvasJSON={pptxResult.canvasJSON as import("@/lib/pptxRenderer").FabricCanvasJSON}
                  fontsUsed={(pptxResult as any).fontsUsed ?? []}
                  warnings={pptxResult.warnings}
                  errors={(pptxResult as any).errors ?? []}
                  textCount={pptxResult.textCount}
                  imageCount={pptxResult.imageCount}
                  shapeCount={(pptxResult as any).shapeCount ?? 0}
                  slideWidthPx={(pptxResult as any).slideWidthPx ?? 1500}
                  slideHeightPx={(pptxResult as any).slideHeightPx ?? 2100}
                />
              )}

              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">
                  Preview Thumbnail <span className="text-zinc-300 font-normal normal-case">(optional â€” auto-generated if skipped)</span>
                </label>
                <div onClick={() => thumbRef.current?.click()}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleThumbPick(f); }}
                  onDragOver={e => e.preventDefault()}
                  className="h-24 border-2 border-dashed border-zinc-200 rounded-2xl overflow-hidden cursor-pointer hover:border-[#722F37]/40 transition-all">
                  {thumbPreview
                    ? <img src={thumbPreview} alt="thumb" className="w-full h-full object-contain" />
                    : <div className="h-full flex flex-col items-center justify-center gap-1 text-zinc-400">
                        <FileImage className="w-7 h-7 text-zinc-300" />
                        <p className="text-xs font-medium">Upload screenshot (or skip â€” auto-generated)</p>
                      </div>}
                  <input ref={thumbRef} type="file" accept="image/*" className="hidden"
                    onChange={e => e.target.files?.[0] && handleThumbPick(e.target.files[0])} />
                </div>
              </div>
            </div>
          )}

          {/* IMAGE ONLY TAB */}
          {tab === "image" && (
            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Template Image (PNG / JPG / WEBP) *</label>
                <div onClick={() => imgRef.current?.click()}
                  onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleImgPick(f); }}
                  onDragOver={e => e.preventDefault()}
                  className="w-full h-40 border-2 border-dashed border-zinc-200 rounded-2xl overflow-hidden cursor-pointer hover:border-[#722F37]/40 transition-all">
                  {imgPreview
                    ? <img src={imgPreview} alt="preview" className="w-full h-full object-contain" />
                    : <div className="h-full flex flex-col items-center justify-center gap-2 text-zinc-400">
                        <FileImage className="w-10 h-10 text-zinc-300" />
                        <p className="text-sm font-medium">Drop your invitation image here</p>
                        <p className="text-xs text-zinc-300">PNG, JPG, WEBP, SVG &mdash; SVG auto-set to Overlay mode</p>
                      </div>}
                  <input ref={imgRef} type="file" accept="image/*,.svg,image/svg+xml" className="hidden"
                    onChange={e => { if (e.target.files?.[0]) { handleImgPick(e.target.files[0]); } if (imgRef.current) imgRef.current.value = ""; }} />
                </div>
                {imgFile && <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1"><Check className="w-3.5 h-3.5 text-emerald-500" />{imgFile.name}</p>}
              </div>
              <div onClick={() => setIsOverlay(v => !v)}
                className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer select-none transition-all ${
                  isOverlay ? "border-[#722F37]/50 bg-rose-50" : "border-zinc-200 hover:border-[#722F37]/25 bg-zinc-50"}`}>
                <div className={`w-5 h-5 rounded-md border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                  isOverlay ? "bg-[#722F37] border-[#722F37]" : "bg-white border-zinc-300"}`}>
                  {isOverlay && <Check className="w-3 h-3 text-white" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-700">ðŸŽ¨ Decoration Overlay Mode</p>
                  <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">Enable for PNG with <strong>transparent background</strong> (flowers, borders). Floats on top &mdash; users change background underneath.</p>
                </div>
              </div>
            </div>
          )}

          {/* Common metadata fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Template Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Royal Gold Wedding"
                className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#722F37]/50 transition-all" />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)}
                className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#722F37]/50 bg-white">
                <option value="wedding">Wedding</option><option value="reception">Reception</option>
                <option value="engagement">Engagement</option><option value="christian">Christian</option>
                <option value="tamil">Tamil</option><option value="muslim">Muslim</option>
                <option value="modern">Modern</option><option value="traditional">Traditional</option>
                {categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as TemplateStatus)}
                className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#722F37]/50 bg-white">
                <option value="draft">Draft</option><option value="published">Published</option><option value="hidden">Hidden</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Tags (comma-separated)</label>
              <input value={tags} onChange={e => setTags(e.target.value)} placeholder="gold, luxury, floral"
                className="w-full border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#722F37]/50" />
            </div>
          </div>
          <div className="p-4 bg-zinc-50 rounded-2xl">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <DollarSign className="w-3.5 h-3.5" />Pricing
            </p>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer"><input type="radio" checked={!isPremium} onChange={() => setIsPremium(false)} className="accent-[#722F37]" /><span className="text-sm font-semibold text-zinc-700">Free</span></label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="radio" checked={isPremium} onChange={() => setIsPremium(true)} className="accent-[#722F37]" /><span className="text-sm font-semibold text-zinc-700 flex items-center gap-1"><Crown className="w-3.5 h-3.5 text-[#D4AF37]" />Premium</span></label>
              {isPremium && (
                <div className="flex items-center gap-2 ml-auto">
                  <select value={currency} onChange={e => setCurrency(e.target.value)} className="border border-zinc-200 rounded-lg px-2 py-1.5 text-sm bg-white">
                    <option>INR</option><option>USD</option><option>EUR</option>
                  </select>
                  <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="299" min="0"
                    className="w-24 border border-zinc-200 rounded-lg px-3 py-1.5 text-sm" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-3.5 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold shadow disabled:opacity-60 flex items-center justify-center gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />{progress || "Saving..."}</> : <><Check className="w-4 h-4" />Save Template</>}
          </button>
        </div>
      </div>
    </div>
  );

}









/* PRICING MODAL */
function PricingModal({
  template, onClose, onSaved, uid,
}: {
  template: FirestoreTemplate;
  onClose: () => void;
  onSaved: (updated: Partial<FirestoreTemplate>) => void;
  uid: string;
}) {
  const [isPremium, setIsPremium] = useState(template.isPremium);
  const [price,     setPrice]     = useState(String(template.price || 0));
  const [currency,  setCurrency]  = useState(template.currency || "INR");
  const [saving,    setSaving]    = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateTemplatePricing(template.id!, isPremium, parseFloat(price) || 0, currency, uid);
      onSaved({ isPremium, price: parseFloat(price) || 0, currency });
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-extrabold text-[#1a0a0c]">Set Pricing</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-zinc-100 rounded-lg"><X className="w-4 h-4 text-zinc-500" /></button>
        </div>
        <p className="text-sm text-zinc-500 mb-5 font-medium truncate">{template.name}</p>

        <div className="flex flex-col gap-4">
          <div className="flex gap-3">
            <button onClick={() => setIsPremium(false)}
              className={`flex-1 py-3 rounded-xl border-2 text-sm font-bold transition-all ${!isPremium ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-zinc-200 text-zinc-500 hover:border-zinc-300"}`}>
              Free
            </button>
            <button onClick={() => setIsPremium(true)}
              className={`flex-1 py-3 rounded-xl border-2 text-sm font-bold transition-all flex items-center justify-center gap-2 ${isPremium ? "border-[#D4AF37] bg-yellow-50 text-[#D4AF37]" : "border-zinc-200 text-zinc-500 hover:border-zinc-300"}`}>
              <Crown className="w-4 h-4" /> Premium
            </button>
          </div>

          {isPremium && (
            <div className="flex gap-2">
              <select value={currency} onChange={e => setCurrency(e.target.value)}
                className="border border-zinc-200 rounded-xl px-3 py-3 text-sm bg-white focus:outline-none focus:border-[#722F37]/50 w-24">
                <option>INR</option><option>USD</option><option>EUR</option><option>GBP</option>
              </select>
              <input type="number" value={price} onChange={e => setPrice(e.target.value)}
                placeholder="299" min="0"
                className="flex-1 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#722F37]/50" />
            </div>
          )}

          <div className="p-3 bg-zinc-50 rounded-xl text-sm text-zinc-600 font-medium">
            Public display: <strong className="text-[#1a0a0c]">
              {isPremium ? `${currency} ${parseFloat(price) || 0}` : "Free"}
            </strong>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 py-3 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50">Cancel</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold disabled:opacity-60 flex items-center justify-center">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Pricing"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢Ã  const importBuiltins = async () => {
    setImporting(true); setImportMsg(""); setError("");
    let count = 0;

    for (const tpl of TEMPLATES) {
      try {
        let finalThumb = tpl.thumbnail || "";
        
        if (!finalThumb) {
          try {
             const cv = document.createElement("canvas");
             cv.width = 300;
             const scale = 300 / tpl.canvasWidth;
             cv.height = Math.round(tpl.canvasHeight * scale);
             const canvas = new fabric.StaticCanvas(cv, { width: cv.width, height: cv.height, renderOnAddRemove: false });
             
             const parsed = JSON.parse(JSON.stringify(tpl.canvasJSON));
             if (parsed.background) canvas.backgroundColor = parsed.background;
             await canvas.loadFromJSON(parsed);
             
             canvas.setDimensions({ width: cv.width, height: cv.height });
             canvas.setZoom(scale);
             canvas.renderAll();
             
             finalThumb = canvas.toDataURL({ format: "jpeg", quality: 0.82, multiplier: 1 });
             canvas.dispose();
          } catch (e) {
             console.error("Auto-thumbnail failed for builtin", e);
          }
        }

        // Use the original slug as Firestore doc ID
        await importBuiltinTemplate(tpl.id, {
          name:            tpl.name,
          category:        tpl.category,
          canvasJSON:      JSON.stringify(tpl.canvasJSON),
          thumbnailBase64: finalThumb,
          canvasWidth:     tpl.canvasWidth,
          canvasHeight:    tpl.canvasHeight,
          status:          "published",
          isPremium:       false,
          price:           0,
          currency:        "INR",
          tags:            tpl.tags || [],
        }, uid);Æ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢Ãƒâ€šÃ‚Â */
export default function TemplatesAdmin({ tabBar }: { tabBar?: React.ReactNode }) {
  const [uid,         setUid]         = useState("");
  const [authed,      setAuthed]      = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [templates,   setTemplates]   = useState<FirestoreTemplate[]>([]);
  const [categories,  setCategories]  = useState<FirestoreCategory[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState("");
  const [filter,      setFilter]      = useState<TemplateStatus | "all">("all");
  const [actionId,    setActionId]    = useState<string | null>(null);
  const [importing,   setImporting]   = useState(false);
  const [importMsg,   setImportMsg]   = useState("");
  const [error,       setError]       = useState("");
  const [showAdd,     setShowAdd]     = useState(false);
  const [pricingTpl,  setPricingTpl]  = useState<FirestoreTemplate | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<FirestoreTemplate | null>(null);
  const [previewTpl,  setPreviewTpl]  = useState<FirestoreTemplate | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (!user) { window.location.href = "/admin/login"; return; }
      setUid(user.uid); setAuthed(true); setAuthLoading(false);
    });
    return unsub;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tpls, cats] = await Promise.all([getAllTemplatesAdmin(), getAllCategories()]);
      setTemplates(tpls);
      setCategories(cats);
    } catch { setError("Failed to load templates from Firestore."); }
    finally { setLoading(false); }
  }, []);

  // â”€â”€ Initial load (categories + full template list for non-realtime data) â”€â”€
  useEffect(() => { if (authed) load(); }, [authed, load]);

  // â”€â”€ Firestore onSnapshot: real-time template sync across all admin sessions â”€â”€
  useEffect(() => {
    if (!authed) return;

    const q = query(collection(db, "templates"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snapshot) => {
      const tpls = snapshot.docs.map(d => ({
        id: d.id,
        // Normalise missing status â†’ "draft" so filter counts always add up
        status: "draft" as TemplateStatus,
        ...d.data(),
      })) as FirestoreTemplate[];
      setTemplates(tpls);
    }, () => {
      // onSnapshot error â€” fall back to manual load
      load();
    });

    // Tab visibility: re-sync on tab focus as a safety net
    const onVisibility = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      unsub();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authed, load]);

  const changeStatus = async (id: string, status: TemplateStatus, name?: string) => {
    setActionId(id);
    try {
      await setTemplateStatus(id, status, uid, name);
      setTemplates(p => p.map(t => t.id === id ? { ...t, status } : t));
    } catch { setError("Status update failed."); }
    finally { setActionId(null); }
  };

  const handleDelete = async (tpl: FirestoreTemplate) => {
    if (!tpl.id) { setError("Cannot delete: missing template ID."); return; }
    setActionId(tpl.id);
    try {
      await deleteTemplate(tpl.id, uid, tpl.name);
      setTemplates(p => p.filter(t => t.id !== tpl.id));
      setDeleteConfirm(null);
    } catch (e) {
      setError(`Delete failed: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally { setActionId(null); }
  };

  const handleDuplicate = async (tpl: FirestoreTemplate) => {
    setActionId(tpl.id!);
    try {
      const id = await createTemplate({
        name:            tpl.name + " (Copy)",
        category:        tpl.category,
        canvasJSON:      tpl.canvasJSON,
        thumbnailBase64: tpl.thumbnailBase64,
        canvasWidth:     tpl.canvasWidth,
        canvasHeight:    tpl.canvasHeight,
        status:          "draft",
        isPremium:       tpl.isPremium,
        price:           tpl.price,
        currency:        tpl.currency,
        tags:            tpl.tags || [],
      }, uid);
      await load();
    } catch { setError("Duplicate failed."); }
    finally { setActionId(null); }
  };

  const importBuiltins = async () => {
    setImporting(true); setImportMsg(""); setError("");
    let count = 0;
    for (const tpl of TEMPLATES) {
      try {
        let finalThumb = tpl.thumbnail || "";
        
        if (!finalThumb) {
          try {
             const cv = document.createElement("canvas");
             cv.width = 300;
             const scale = 300 / tpl.canvasWidth;
             cv.height = Math.round(tpl.canvasHeight * scale);
             const canvas = new fabric.StaticCanvas(cv, { width: cv.width, height: cv.height, renderOnAddRemove: false });
             
             const parsed = JSON.parse(JSON.stringify(tpl.canvasJSON));
             if (parsed.background) canvas.backgroundColor = parsed.background;
             await canvas.loadFromJSON(parsed);
             
             canvas.setDimensions({ width: cv.width, height: cv.height });
             canvas.setZoom(scale);
             canvas.renderAll();
             
             finalThumb = canvas.toDataURL({ format: "jpeg", quality: 0.82, multiplier: 1 });
             canvas.dispose();
          } catch (e) {
             console.error("Auto-thumbnail failed for builtin", e);
          }
        }
        // Use the original slug as Firestore doc ID ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â preserves /editor/{slug} links
        await importBuiltinTemplate(tpl.id, {
          name:            tpl.name,
          category:        tpl.category,
          canvasJSON:      JSON.stringify(tpl.canvasJSON),
          thumbnailBase64: finalThumb,
          canvasWidth:     tpl.canvasWidth,
          canvasHeight:    tpl.canvasHeight,
          status:          "published",
          isPremium:       false,
          price:           0,
          currency:        "INR",
          tags:            tpl.tags || [],
        }, uid);
        count++;
      } catch { /* skip if already exists */ }
    }
    await load();
    setImportMsg(`âœ… ${count} templates imported. Editor links preserved.`);
    setImporting(false);
  };


  const filtered = templates.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) &&
    (filter === "all" || t.status === filter)
  );

  if (authLoading) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F4F1] flex">
      <AdminSidebar active="/admin/templates" />

      {/* Right column: tabBar on top (normal flow), then scrollable main */}
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">

        {/* Tab bar â€” normal flow, no fixed positioning, no offset hacks */}
        {tabBar && <div className="bg-white border-b border-zinc-200 z-30 flex-shrink-0">{tabBar}</div>}

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
              <Trash2 className="w-7 h-7 text-red-500" />
            </div>
            <h3 className="text-lg font-extrabold text-[#1a0a0c] mb-2">Delete Template?</h3>
            <p className="text-zinc-500 text-sm mb-1 font-medium">&ldquo;{deleteConfirm.name}&rdquo;</p>
            <p className="text-zinc-400 text-xs mb-7">This will permanently remove it from Firestore and the public site. Analytics data is preserved.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-3 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirm)} disabled={actionId === deleteConfirm.id}
                className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2">
                {actionId === deleteConfirm.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Trash2 className="w-4 h-4" />Delete</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Template Modal */}
      {showAdd && (
        <AddTemplateModal
          onClose={() => setShowAdd(false)}
          onSaved={tpl => { setTemplates(p => [tpl, ...p]); setShowAdd(false); }}
          uid={uid}
          categories={categories}
        />
      )}

      {/* Pricing Modal */}
      {pricingTpl && (
        <PricingModal
          template={pricingTpl}
          uid={uid}
          onClose={() => setPricingTpl(null)}
          onSaved={upd => {
            setTemplates(p => p.map(t => t.id === pricingTpl.id ? { ...t, ...upd } : t));
            setPricingTpl(null);
          }}
        />
      )}

        {/* Main â€” scrollable, tabBar is above in normal flow so no offset needed */}
        <main className="flex-1 overflow-auto">

          {/* â”€â”€ Sticky header: title + search + filter pills + Add button â”€â”€ */}
          <div className="bg-white border-b border-zinc-100 sticky top-0 z-20 shadow-sm">
          {/* Row 1: Title + Add */}
          <div className="px-4 lg:px-8 pt-4 pb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="text-lg lg:text-xl font-extrabold text-[#1a0a0c] shrink-0">Templates</h1>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-zinc-100 text-zinc-500">
                {templates.length} total
              </span>
              {filtered.length !== templates.length && (
                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#722F37]/10 text-[#722F37]">
                  {filtered.length} shown
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => setShowAdd(true)}
                className="flex items-center gap-1.5 px-3 lg:px-5 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-xs lg:text-sm font-bold shadow hover:brightness-110 transition-all">
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Template</span>
                <span className="sm:hidden">Add</span>
              </button>
            </div>
          </div>

          {/* Row 2: Search + Filter pills â€” scrollable so Archived is never clipped */}
          <div className="px-4 lg:px-8 pb-3 flex items-center gap-2 overflow-x-auto">
            <div className="relative flex-shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="pl-8 pr-3 py-1.5 border border-zinc-200 rounded-lg text-xs bg-zinc-50 focus:outline-none focus:border-[#722F37]/40 focus:bg-white transition-colors w-40 lg:w-52" />
            </div>
            <div className="flex gap-1.5 flex-nowrap">
              {([
                { key: "all",       label: "All",       color: "bg-zinc-800 text-white",                           inactive: "bg-zinc-100 text-zinc-500 hover:bg-zinc-200",       count: templates.length },
                { key: "published", label: "Published", color: "bg-emerald-600 text-white",                        inactive: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100", count: templates.filter(t => t.status === "published").length },
                { key: "draft",     label: "Draft",     color: "bg-amber-500 text-white",                          inactive: "bg-amber-50 text-amber-700 hover:bg-amber-100",       count: templates.filter(t => t.status === "draft").length },
                { key: "hidden",    label: "Hidden",    color: "bg-zinc-500 text-white",                           inactive: "bg-zinc-100 text-zinc-600 hover:bg-zinc-200",         count: templates.filter(t => t.status === "hidden").length },
                { key: "archived",  label: "Archived",  color: "bg-red-500 text-white",                            inactive: "bg-red-50 text-red-600 hover:bg-red-100",             count: templates.filter(t => t.status === "archived").length },
              ] as const).map(({ key, label, color, inactive, count }) => (
                <button key={key} onClick={() => setFilter(key)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${filter === key ? color : inactive}`}>
                  {label}
                  <span className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black ${filter === key ? "bg-white/20" : "bg-black/8"}`}>
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 lg:p-8">

        {/* Toasts */}
        {importMsg && (
          <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-sm text-emerald-700 font-medium flex items-center gap-2.5">
            <div className="w-7 h-7 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 text-emerald-600" />
            </div>
            {importMsg}
            <button onClick={() => setImportMsg("")} className="ml-auto p-1 hover:bg-emerald-100 rounded-lg"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
        {error && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 font-medium flex items-center gap-2.5">
            <div className="w-7 h-7 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4 text-red-600" />
            </div>
            {error}
            <button onClick={() => setError("")} className="ml-auto p-1 hover:bg-red-100 rounded-lg"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {/* â”€â”€ Stat cards â”€â”€ */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {[
            { label: "Published", count: templates.filter(t => t.status === "published").length, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-100", dot: "bg-emerald-500" },
            { label: "Draft",     count: templates.filter(t => t.status === "draft").length,     color: "text-amber-600",   bg: "bg-amber-50",   border: "border-amber-100",   dot: "bg-amber-500"  },
            { label: "Hidden",    count: templates.filter(t => t.status === "hidden").length,    color: "text-zinc-600",    bg: "bg-zinc-50",    border: "border-zinc-200",    dot: "bg-zinc-400"   },
            { label: "Archived",  count: templates.filter(t => t.status === "archived").length,  color: "text-red-600",     bg: "bg-red-50",     border: "border-red-100",     dot: "bg-red-500"    },
            { label: "Premium â˜…",  count: templates.filter(t => t.isPremium).length,              color: "text-amber-700",   bg: "bg-yellow-50",  border: "border-yellow-100",  dot: "bg-yellow-500" },
          ].map(s => (
            <div key={s.label} className={`${s.bg} border ${s.border} rounded-2xl p-4 flex items-center gap-3`}>
              <div className={`w-2.5 h-2.5 rounded-full ${s.dot} shrink-0`} />
              <div>
                <p className="text-xs text-zinc-400 font-semibold">{s.label}</p>
                <p className={`text-2xl font-black ${s.color} leading-none mt-0.5`}>{s.count}</p>
              </div>
            </div>
          ))}
        </div>

        {/* â”€â”€ Template table â”€â”€ */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-zinc-100">
            <Loader2 className="w-8 h-8 text-[#722F37] animate-spin mb-3" />
            <p className="text-zinc-400 text-sm font-medium">Loading templates...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-2xl border border-zinc-100">
            <div className="w-16 h-16 bg-zinc-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-zinc-100">
              <FileImage className="w-7 h-7 text-zinc-300" />
            </div>
            <p className="text-zinc-500 font-semibold">No templates found</p>
            <p className="text-zinc-300 text-sm mt-1">
              {search ? `No results for "${search}"` : "Click Add Template to get started"}
            </p>
          </div>
        ) : (
          <div>
            {/* â”€â”€ MOBILE: card layout (hidden on md+) â”€â”€ */}
            <div className="md:hidden flex flex-col gap-3 mb-4">
              {filtered.map(tpl => (
                <div key={tpl.id} className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <button onClick={() => setPreviewTpl(tpl)} className="flex-shrink-0">
                      {tpl.thumbnailBase64 ? (
                        <img src={tpl.thumbnailBase64} alt={tpl.name}
                          className="w-12 h-[72px] object-cover rounded-xl border border-zinc-200 shadow-sm" />
                      ) : (
                        <div className="w-12 h-[72px] bg-gradient-to-b from-zinc-100 to-zinc-50 rounded-xl flex items-center justify-center border border-zinc-200">
                          <FileImage className="w-5 h-5 text-zinc-300" />
                        </div>
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-[#1a0a0c] truncate">{tpl.name}</p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${statusStyle(tpl.status)}`}>
                          {tpl.status || "draft"}
                        </span>
                        {tpl.isPremium && (
                          <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 border border-amber-100 rounded text-[9px] font-bold flex items-center gap-0.5">
                            <Crown className="w-2 h-2" />Premium
                          </span>
                        )}
                        <span className="text-[10px] text-zinc-400 font-semibold">
                          {tpl.isPremium ? `${tpl.currency} ${tpl.price}` : "Free"}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-0.5">{tpl.usageCount || 0} uses Â· {tpl.viewCount || 0} views</p>
                    </div>
                  </div>
                  {/* Mobile action buttons â€” 5 columns, labeled */}
                  <div className="grid grid-cols-5 gap-1.5">
                    <button onClick={() => setPreviewTpl(tpl)}
                      className="flex flex-col items-center gap-0.5 py-2 bg-violet-50 text-violet-600 rounded-xl text-[9px] font-bold">
                      <Eye className="w-3.5 h-3.5" />Preview
                    </button>
                    {tpl.status !== "published" ? (
                      <button onClick={() => changeStatus(tpl.id!, "published", tpl.name)}
                        className="flex flex-col items-center gap-0.5 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-bold">
                        <Globe className="w-3.5 h-3.5" />Publish
                      </button>
                    ) : (
                      <button onClick={() => changeStatus(tpl.id!, "draft", tpl.name)}
                        className="flex flex-col items-center gap-0.5 py-2 bg-amber-50 text-amber-600 rounded-xl text-[9px] font-bold">
                        <Pencil className="w-3.5 h-3.5" />Draft
                      </button>
                    )}
                    <button onClick={() => changeStatus(tpl.id!, "hidden", tpl.name)}
                      className="flex flex-col items-center gap-0.5 py-2 bg-zinc-50 text-zinc-500 rounded-xl text-[9px] font-bold">
                      <EyeOff className="w-3.5 h-3.5" />Hide
                    </button>
                    <button onClick={() => setPricingTpl(tpl)}
                      className="flex flex-col items-center gap-0.5 py-2 bg-yellow-50 text-yellow-600 rounded-xl text-[9px] font-bold">
                      <DollarSign className="w-3.5 h-3.5" />Price
                    </button>
                    <button onClick={() => setDeleteConfirm(tpl)}
                      className="flex flex-col items-center gap-0.5 py-2 bg-red-50 text-red-500 rounded-xl text-[9px] font-bold">
                      <Trash2 className="w-3.5 h-3.5" />Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* â”€â”€ DESKTOP: table (md+) â”€â”€ */}
            <div className="hidden md:block bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-x-auto">
              <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b border-zinc-100 bg-gradient-to-r from-zinc-50 to-white">
                  {["Template", "Status", "Pricing", "Usage", "Actions"].map(h => (
                    <th key={h} className={`px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest ${h === "Actions" ? "text-right" : "text-left"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {filtered.map(tpl => (
                  <tr key={tpl.id} className="hover:bg-[#722F37]/[0.02] transition-colors group">

                    {/* Template info */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <button onClick={() => setPreviewTpl(tpl)} className="flex-shrink-0 relative">
                          {tpl.thumbnailBase64 ? (
                            <img src={tpl.thumbnailBase64} alt={tpl.name}
                              className="w-12 h-[85px] object-cover rounded-xl border border-zinc-200 group-hover:border-[#722F37]/30 transition-all shadow-sm" />
                          ) : (
                            <div className="w-12 h-[85px] bg-gradient-to-b from-zinc-100 to-zinc-50 rounded-xl flex items-center justify-center border border-zinc-200 group-hover:border-[#722F37]/30 transition-all">
                              <FileImage className="w-5 h-5 text-zinc-300" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/50 rounded-xl opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                            <Eye className="w-4 h-4 text-white" />
                          </div>
                        </button>
                        <div className="min-w-0">
                          <p className="font-bold text-[#1a0a0c] text-sm leading-tight truncate max-w-[200px]">{tpl.name}</p>
                          <p className="text-xs text-zinc-400 capitalize mt-0.5">{tpl.category}</p>
                          {/* Badges row */}
                          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                            {(tpl as any).source === "supabase" ? (
                              <span className="px-1.5 py-0.5 bg-sky-50 text-sky-600 border border-sky-100 rounded text-[9px] font-bold leading-none">â˜ï¸ ZIP</span>
                            ) : (
                              <span className="px-1.5 py-0.5 bg-orange-50 text-orange-500 border border-orange-100 rounded text-[9px] font-bold leading-none">ðŸ”¥ Built-in</span>
                            )}
                            {tpl.isPremium && (
                              <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 border border-amber-100 rounded text-[9px] font-bold leading-none flex items-center gap-0.5">
                                <Crown className="w-2 h-2" />Premium
                              </span>
                            )}
                            <span className="text-[9px] text-zinc-300 font-mono truncate">{tpl.id?.slice(0, 7)}â€¦</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize ${statusStyle(tpl.status)}`}>
                        {tpl.status || "draft"}
                      </span>
                    </td>

                    {/* Pricing */}
                    <td className="px-4 py-3.5">
                      <button onClick={() => setPricingTpl(tpl)}
                        className="flex items-center gap-1 text-sm font-semibold text-[#1a0a0c] hover:text-[#722F37] transition-colors group/price">
                        <span>{tpl.isPremium ? `${tpl.currency} ${tpl.price}` : "Free"}</span>
                        <Edit2 className="w-3 h-3 opacity-0 group-hover/price:opacity-40 transition-opacity" />
                      </button>
                    </td>

                    {/* Usage */}
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-bold text-[#1a0a0c]">{tpl.usageCount || 0}</p>
                      <p className="text-[11px] text-zinc-400">{tpl.viewCount || 0} views</p>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-0.5">
                        {actionId === tpl.id ? (
                          <Loader2 className="w-4 h-4 animate-spin text-zinc-400 mx-3" />
                        ) : (
                          <>
                            <button onClick={() => setPreviewTpl(tpl)} title="Preview"
                              className="p-2 text-violet-500 hover:bg-violet-50 rounded-lg transition-colors">
                              <Eye className="w-4 h-4" />
                            </button>
                            {tpl.status !== "published" && (
                              <button onClick={() => changeStatus(tpl.id!, "published", tpl.name)} title="Publish"
                                className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                                <Globe className="w-4 h-4" />
                              </button>
                            )}
                            {tpl.status !== "draft" && (
                              <button onClick={() => changeStatus(tpl.id!, "draft", tpl.name)} title="Set Draft"
                                className="p-2 text-amber-500 hover:bg-amber-50 rounded-lg transition-colors">
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            {tpl.status !== "hidden" && (
                              <button onClick={() => changeStatus(tpl.id!, "hidden", tpl.name)} title="Hide"
                                className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg transition-colors">
                                <EyeOff className="w-4 h-4" />
                              </button>
                            )}
                            <a href={`/admin/template-editor?id=${tpl.id}`} target="_blank" rel="noopener noreferrer" title="Edit in Admin Editor"
                              className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-colors">
                              <Edit2 className="w-4 h-4" />
                            </a>
                            <button onClick={() => handleDuplicate(tpl)} title="Duplicate"
                              className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                              <Copy className="w-4 h-4" />
                            </button>
                            <button onClick={() => setDeleteConfirm(tpl)} title="Delete"
                              className="p-2 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Footer */}
              <div className="px-5 py-3.5 border-t border-zinc-50 bg-zinc-50/50 flex items-center justify-between">
                <p className="text-xs text-zinc-400 font-medium">
                  Showing <span className="font-bold text-zinc-600">{filtered.length}</span> of <span className="font-bold text-zinc-600">{templates.length}</span> templates
                </p>
                <button onClick={() => importBuiltins()} disabled={importing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-bold text-zinc-500 hover:text-[#722F37] hover:border-[#722F37]/30 transition-all disabled:opacity-50">
                  {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Import Built-ins
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
        </main>

      {/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ PREVIEW MODAL ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ */}
      {previewTpl && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewTpl(null)}>
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row"
            onClick={e => e.stopPropagation()}>

            {/* Left ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â visual preview */}
            <div className="w-full md:w-64 bg-zinc-900 flex-shrink-0 flex items-center justify-center p-6 min-h-[300px]">
              {previewTpl.thumbnailBase64 ? (
                <img src={previewTpl.thumbnailBase64} alt={previewTpl.name}
                  className="w-full max-h-[500px] object-contain rounded-2xl shadow-2xl border border-white/10" />
              ) : (
                <div className="w-full aspect-[9/16] bg-gradient-to-b from-[#722F37]/20 to-[#D4AF37]/10 rounded-2xl border border-white/10 flex flex-col items-center justify-center gap-3">
                  <FileImage className="w-12 h-12 text-white/20" />
                  <p className="text-white/30 text-xs font-medium">No thumbnail uploaded</p>
                  <p className="text-white/20 text-[10px] text-center px-4">Upload a preview image in the Add Template modal</p>
                </div>
              )}
            </div>

            {/* Right ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â details */}
            <div className="flex-1 p-8 overflow-y-auto flex flex-col">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize ${STATUS_STYLE[previewTpl.status]}`}>
                      {previewTpl.status}
                    </span>
                    {previewTpl.isPremium && (
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-600 border border-amber-100 flex items-center gap-1">
                        <Crown className="w-3 h-3" /> Premium &mdash; {previewTpl.currency} {previewTpl.price}
                      </span>
                    )}
                  </div>
                  <h2 className="font-heading text-2xl font-bold text-[#1a0a0c]">{previewTpl.name}</h2>
                  <p className="text-sm text-zinc-400 capitalize mt-1">{previewTpl.category} template</p>
                </div>
                <button onClick={() => setPreviewTpl(null)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors flex-shrink-0">
                  <X className="w-5 h-5 text-zinc-400" />
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {[
                  { label: "Total Uses",  value: previewTpl.usageCount || 0, color: "text-emerald-600",  bg: "bg-emerald-50" },
                  { label: "Total Views", value: previewTpl.viewCount  || 0, color: "text-blue-600",    bg: "bg-blue-50" },
                  { label: "Canvas W",    value: `${previewTpl.canvasWidth}px`,  color: "text-violet-600", bg: "bg-violet-50" },
                  { label: "Canvas H",    value: `${previewTpl.canvasHeight}px`, color: "text-orange-600", bg: "bg-orange-50" },
                ].map(s => (
                  <div key={s.label} className={`${s.bg} rounded-xl p-3`}>
                    <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">{s.label}</p>
                    <p className={`text-lg font-black ${s.color} mt-0.5`}>{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Tags */}
              {previewTpl.tags?.length > 0 && (
                <div className="mb-6">
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewTpl.tags.map(tag => (
                      <span key={tag} className="px-2.5 py-1 bg-zinc-100 text-zinc-500 rounded-full text-xs font-medium">#{tag}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* ID */}
              <div className="mb-6 p-3 bg-zinc-50 rounded-xl">
                <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider mb-1">Firestore ID</p>
                <p className="font-mono text-xs text-zinc-500 break-all">{previewTpl.id}</p>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-auto pt-4 border-t border-zinc-100">
                <a href={`/admin/template-editor?id=${previewTpl.id}`} target="_blank" rel="noopener noreferrer"
                  className="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-xl font-bold text-sm text-center flex items-center justify-center gap-2 hover:brightness-105 transition-all">
                  <Edit2 className="w-4 h-4" /> Edit in Admin Editor
                </a>
                <a href={`/editor/${previewTpl.id}`} target="_blank" rel="noopener noreferrer"
                  className="flex-1 py-3 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl font-bold text-sm text-center flex items-center justify-center gap-2 hover:brightness-105 transition-all">
                  <ExternalLink className="w-4 h-4" /> Preview
                </a>
                <button onClick={() => { setPreviewTpl(null); setDeleteConfirm(previewTpl); }}
                  className="px-4 py-3 border border-red-200 text-red-500 rounded-xl font-bold text-sm hover:bg-red-50 transition-all flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
