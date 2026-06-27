/* ========================================
   JSON → FABRIC.JS NORMALIZER
   Handles multiple JSON formats and
   normalizes to editable 1080×1920 canvas.
   ======================================== */

import { BASE_W, BASE_H, normalizeToBase } from "../canvas/scaler";
import { ConversionResult } from "./index";

export function normalizeJsonToFabric(jsonString: string): ConversionResult {
  const warnings: string[] = [];

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(jsonString) as Record<string, unknown>;
  } catch {
    throw new Error("Invalid JSON: could not parse file");
  }

  // ── Detect format ────────────────────────────────────────────

  // Format A: Native Fabric.js JSON ({ version, objects, background })
  if (raw.objects && Array.isArray(raw.objects)) {
    return normalizeFabricJson(raw, warnings);
  }

  // Format B: PPTX text extraction ({ slides: [{ texts: [] }] })
  if (raw.slides && Array.isArray(raw.slides)) {
    return convertPptxExtractJson(raw, warnings);
  }

  // Format C: Simple text zones array ({ zones: [] })
  if (raw.zones && Array.isArray(raw.zones)) {
    return convertZonesJson(raw, warnings);
  }

  // Format D: Wrap single text block
  if (typeof raw.text === "string" || typeof raw.content === "string") {
    return wrapSingleText(raw, warnings);
  }

  throw new Error("Unknown JSON format. Expected Fabric.js canvas JSON, PPTX extraction, or zones array.");
}

// ── Format A: Native Fabric.js JSON ─────────────────────────
function normalizeFabricJson(
  raw: Record<string, unknown>,
  warnings: string[]
): ConversionResult {
  const srcW = (raw.width  as number) || BASE_W;
  const srcH = (raw.height as number) || BASE_H;
  const needsScale = srcW !== BASE_W || srcH !== BASE_H;

  if (needsScale) {
    warnings.push(`Rescaled from ${srcW}×${srcH} to ${BASE_W}×${BASE_H}`);
  }

  const rawObjects = raw.objects as Record<string, unknown>[];
  let textCount = 0;
  let imageCount = 0;

  const objects = rawObjects.map(obj => {
    const type = ((obj.type as string) ?? "").toLowerCase();
    const normalized = needsScale ? normalizeToBase(obj, srcW, srcH) : { ...obj };

    // Force lowercase type (Fabric.js v6 uses capital types in toJSON)
    normalized.type = type;

    // Force all textboxes to be editable
    if (type === "textbox" || type === "text" || type === "i-text") {
      normalized.type      = "textbox";
      normalized.editable  = true;
      normalized.selectable = true;
      normalized.evented   = true;
      textCount++;
    }

    // Keep background locked
    if (type === "image" || type === "Image") {
      if ((normalized.name as string) === "background" ||
          (normalized.name as string) === "decorative-frame") {
        normalized.selectable  = false;
        normalized.evented     = false;
        (normalized as Record<string, unknown>).hasControls = false;
      }
      imageCount++;
    }

    return normalized;
  });

  const bg = (raw.background as string) || "#FFFFFF";

  return {
    fabricJSON: JSON.stringify({ version: "6.0.0", width: BASE_W, height: BASE_H, background: bg, objects }),
    warnings,
    slideCount: 1,
    textCount,
    imageCount,
    bgColor: bg,
  };
}

// ── Format B: PPTX Text Extraction JSON ─────────────────────
function convertPptxExtractJson(
  raw: Record<string, unknown>,
  warnings: string[]
): ConversionResult {
  const slides = raw.slides as Record<string, unknown>[];
  const slide  = slides[0] ?? {};
  const texts  = (slide.texts as { text: string; x?: number; y?: number; fontSize?: number; color?: string }[]) ?? [];

  const objects = texts.map((t, i) => ({
    type:       "textbox", version: "6.0.0",
    name:       `text_${i}`,
    text:       t.text,
    left:       (t.x ?? 60) * (BASE_W / 960),
    top:        (t.y ?? 60 + i * 80) * (BASE_H / 540),
    width:      BASE_W - 120,
    fontSize:   Math.round((t.fontSize ?? 28) * (BASE_W / 960)),
    fill:       t.color ?? "#2C2C2C",
    fontFamily: "Cormorant Garamond",
    textAlign:  "center",
    lineHeight: 1.3,
    editable: true, selectable: true, evented: true,
  }));

  warnings.push("Converted from PPTX text extraction format. Positions are approximate.");

  return {
    fabricJSON: JSON.stringify({ version: "6.0.0", width: BASE_W, height: BASE_H, background: "#FFFFFF", objects }),
    warnings,
    slideCount: slides.length,
    textCount: texts.length,
    imageCount: 0,
    bgColor: "#FFFFFF",
  };
}

// ── Format C: Zones Array ────────────────────────────────────
function convertZonesJson(
  raw: Record<string, unknown>,
  warnings: string[]
): ConversionResult {
  const zones = raw.zones as Record<string, unknown>[];
  const bg    = (raw.background as string) ?? "#FFFFFF";

  const objects = zones.map((z, i) => ({
    type: "textbox", version: "6.0.0",
    name:       (z.name as string)       ?? `zone_${i}`,
    text:       (z.text as string)       ?? (z.defaultValue as string) ?? "Edit me",
    left:       ((z.x as number)         ?? 60),
    top:        ((z.y as number)         ?? 60 + i * 100),
    width:      ((z.width as number)     ?? BASE_W - 120),
    fontSize:   ((z.fontSize as number)  ?? 40),
    fill:       ((z.color as string)     ?? "#2C2C2C"),
    fontFamily: ((z.fontFamily as string) ?? "Cormorant Garamond"),
    textAlign:  ((z.align as string)     ?? "center"),
    lineHeight: 1.3,
    editable: true, selectable: true, evented: true,
  }));

  return {
    fabricJSON: JSON.stringify({ version: "6.0.0", width: BASE_W, height: BASE_H, background: bg, objects }),
    warnings,
    slideCount: 1,
    textCount: objects.length,
    imageCount: 0,
    bgColor: bg,
  };
}

// ── Format D: Single text block ──────────────────────────────
function wrapSingleText(
  raw: Record<string, unknown>,
  warnings: string[]
): ConversionResult {
  warnings.push("Single text block detected — placed as editable text zone.");
  const text = (raw.text ?? raw.content ?? raw.body ?? "") as string;
  return {
    fabricJSON: JSON.stringify({
      version: "6.0.0", width: BASE_W, height: BASE_H, background: "#FFFFFF",
      objects: [{
        type: "textbox", version: "6.0.0", name: "text",
        text, left: 60, top: BASE_H * 0.4, width: BASE_W - 120,
        fontSize: 48, fontFamily: "Cormorant Garamond", fill: "#2C2C2C",
        textAlign: "center", lineHeight: 1.4,
        editable: true, selectable: true, evented: true,
      }],
    }),
    warnings,
    slideCount: 1,
    textCount: 1,
    imageCount: 0,
    bgColor: "#FFFFFF",
  };
}
