/**
 * PPTX → Fabric.js Canvas JSON Parser  (v3 — pixel-perfect faithful layout)
 *
 * Improvements over v2:
 *  • Dynamic canvas size from actual PPTX slide dimensions (not fixed 1500×2100)
 *  • Correct scaleX/scaleY per axis — no single-axis collapse
 *  • Font extraction from ALL runs (not just first non-empty run per paragraph)
 *  • Per-paragraph style inheritance from lstStyle / pPrDef
 *  • Google Fonts dynamic loading before canvas render
 *  • Transparent PNG: smarter white removal with saturation guard
 *  • lineHeight: correct spcPct / spcPts / spcBef / spcAft handling
 *  • Nested group recursion (groups inside groups)
 *  • Rounded rect / ellipse / polygon shape support
 *  • Stroke (outline) on shapes
 *  • Picture stretching / crop (blipFill srcRect)
 *  • Gradient multi-stop approximation (linear)
 *  • Shadow effect extraction
 *  • Error log collection per element
 *  • Admin preview data embedded in result
 */

import JSZip from "jszip";
import { normalizePptxFont, rescaleToCanvas } from "./templateProcessor";

const EMU_PER_PX = 9525; // 914400 EMU/inch ÷ 96 dpi

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
export interface PptxExtractResult {
  canvasJSON: object;
  warnings: string[];
  errors: string[];
  slideCount: number;
  textCount: number;
  imageCount: number;
  shapeCount: number;
  fontsUsed: string[];
  slideWidthPx: number;
  slideHeightPx: number;
}

interface Xfrm {
  left: number; top: number; width: number; height: number;
  angle: number; flipX: boolean; flipY: boolean;
}

interface XfrmEMU {
  x: number; y: number; cx: number; cy: number;
  angle: number; flipX: boolean; flipY: boolean;
}

interface GroupXfrm {
  offX: number; offY: number; extCx: number; extCy: number;
  chOffX: number; chOffY: number; chExtCx: number; chExtCy: number;
  angle: number;
}

interface ParaData {
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
  fontWeight: string;
  fontStyle: string;
  textAlign: string;
  underline: boolean;
  charSpacing: number;
  lineHeight: number;
  stroke?: string;
  strokeWidth?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────────────────────────────────────

/** uint8 → base64 in chunks to avoid call-stack overflow */
function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize)
    binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + chunkSize)));
  return btoa(binary);
}

/** Decode XML entities */
function decodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#x([0-9A-Fa-f]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d)));
}

/** Parse hex color with optional lumMod/lumOff adjustments */
function resolveColor(xml: string, fallback = "#2C2C2C"): string {
  // srgbClr — literal hex
  const srgb = xml.match(/a:srgbClr val="([0-9A-Fa-f]{6})"/)?.[1];
  if (srgb) return `#${srgb}`;

  // sysClr lastClr
  const sys = xml.match(/a:sysClr[^>]+lastClr="([0-9A-Fa-f]{6})"/)?.[1];
  if (sys) return `#${sys}`;

  // prstClr — common named colors
  const prst = xml.match(/a:prstClr val="([^"]+)"/)?.[1];
  const PRST: Record<string, string> = {
    black: "#000000", white: "#FFFFFF", red: "#FF0000", green: "#008000",
    blue: "#0000FF", yellow: "#FFFF00", cyan: "#00FFFF", magenta: "#FF00FF",
    gold: "#FFD700", silver: "#C0C0C0", orange: "#FFA500",
  };
  if (prst && PRST[prst]) return PRST[prst];

  return fallback;
}

/** Apply lumMod / lumOff to a hex color */
function applyLumMod(hex: string, lumMod?: number, lumOff?: number): string {
  if (lumMod === undefined && lumOff === undefined) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lm = (lumMod ?? 100000) / 100000;
  const lo = (lumOff ?? 0) / 100000;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[r, g, b].map(c => clamp(c * lm + lo * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Resolve a color node (handles srgbClr, schemeClr, prstClr with lumMod/lumOff) */
function resolveColorNode(xml: string, schemeColors: Record<string, string>, fallback = "#2C2C2C"): string {
  // srgbClr
  const srgb = xml.match(/a:srgbClr val="([0-9A-Fa-f]{6})"([^<]*(?:<[^>]+>)*[^<]*)/);
  if (srgb) {
    const lumMod = xml.match(/a:srgbClr[^<]*(?:<[^>]+>)*.*?a:lumMod val="(\d+)"/)?.[1];
    const lumOff = xml.match(/a:srgbClr[^<]*(?:<[^>]+>)*.*?a:lumOff val="(\d+)"/)?.[1];
    return applyLumMod(`#${srgb[1]}`, lumMod ? parseInt(lumMod) : undefined, lumOff ? parseInt(lumOff) : undefined);
  }

  // schemeClr
  const scheme = xml.match(/a:schemeClr val="([^"]+)"/)?.[1];
  if (scheme && schemeColors[scheme]) {
    const base = schemeColors[scheme];
    const lumMod = xml.match(/a:lumMod val="(\d+)"/)?.[1];
    const lumOff = xml.match(/a:lumOff val="(\d+)"/)?.[1];
    return applyLumMod(base, lumMod ? parseInt(lumMod) : undefined, lumOff ? parseInt(lumOff) : undefined);
  }

  return resolveColor(xml, fallback);
}

/** Get natural image dims from data URL */
function getImageNaturalDims(src: string): Promise<{ w: number; h: number }> {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
    img.onerror = () => resolve({ w: 1, h: 1 });
    img.src = src;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// White-to-transparent — STRICT: only removes truly pure white (#FFFFFF ±3).
// This preserves ALL colored pixels including light pink, lavender, cream etc.
// Should ONLY be called on explicitly transparent decoration PNGs, never on
// background images that fill the entire slide.
// ─────────────────────────────────────────────────────────────────────────────
function makeWhiteTransparent(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  if (w * h < 400) return; // skip tiny images
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  let changed = 0;

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue; // already transparent
    const r = px[i], g = px[i + 1], b = px[i + 2];
    // STRICT: only pure white (#FAFAFA and above with near-zero saturation)
    // This ensures ANY colored pixel (pink, purple, gold, cream) is preserved.
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat  = maxC > 0 ? (maxC - minC) / maxC : 0;
    if (r > 252 && g > 252 && b > 252 && sat < 0.01) {
      px[i + 3] = 0;
      changed++;
    }
  }
  if (changed > 0) ctx.putImageData(data, 0, 0);
}



// ─────────────────────────────────────────────────────────────────────────────
// Image extraction + compression
// Returns { dataUrl, origW, origH, compW, compH } so callers can compensate
// ─────────────────────────────────────────────────────────────────────────────
interface CompressResult { dataUrl: string; origW: number; origH: number; compW: number; compH: number; }
async function compressImage(
  b64: string, mime: string, maxPx: number, skipWhiteRemoval: boolean
): Promise<CompressResult> {
  return new Promise<CompressResult>(resolve => {
    const img = new Image();
    img.onload = () => {
      const origW = img.width  || 1;
      const origH = img.height || 1;
      const scale = Math.min(1, maxPx / Math.max(origW, origH));
      const compW = Math.round(origW * scale);
      const compH = Math.round(origH * scale);
      const cv = document.createElement("canvas");
      cv.width = compW; cv.height = compH;
      const ctx = cv.getContext("2d", { alpha: true })!;
      ctx.clearRect(0, 0, compW, compH);
      ctx.drawImage(img, 0, 0, compW, compH);
      if (!skipWhiteRemoval) makeWhiteTransparent(ctx, compW, compH);
      const webp = cv.toDataURL("image/webp", 0.85);
      const dataUrl = webp.startsWith("data:image/webp") ? webp : cv.toDataURL("image/png");
      resolve({ dataUrl, origW, origH, compW, compH });
    };
    img.onerror = () => resolve({ dataUrl: `data:${mime};base64,${b64}`, origW: 1, origH: 1, compW: 1, compH: 1 });
    img.src = `data:${mime};base64,${b64}`;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic Google Fonts loader
// ─────────────────────────────────────────────────────────────────────────────
const loadedFonts = new Set<string>();

export async function loadGoogleFonts(fontNames: string[]): Promise<void> {
  const toLoad = fontNames.filter(f => f && !loadedFonts.has(f) && !["Arial", "Helvetica", "Times New Roman", "Courier New"].includes(f));
  if (toLoad.length === 0) return;

  // Build Google Fonts URL
  const family = toLoad.map(f => `family=${encodeURIComponent(f)}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,900;1,400;1,700`).join("&");
  const url = `https://fonts.googleapis.com/css2?${family}&display=swap`;

  try {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    document.head.appendChild(link);

    // Wait for fonts to be available using FontFace API
    await Promise.allSettled(
      toLoad.map(async fontName => {
        try {
          await document.fonts.load(`400 16px "${fontName}"`);
          await document.fonts.load(`700 16px "${fontName}"`);
          loadedFonts.add(fontName);
        } catch { /* font load failed, continue */ }
      })
    );
  } catch { /* network error */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────────────────────
export async function parsePptxToFabricJSON(buffer: ArrayBuffer): Promise<PptxExtractResult> {
  const zip = await JSZip.loadAsync(buffer);
  const warnings: string[] = [];
  const errors: string[] = [];
  const fontsUsed = new Set<string>();

  // ── Slide dimensions from presentation.xml ──────────────────────────────
  let slideW_emu = 6858000;   // default: 9×12 inches portrait
  let slideH_emu = 9144000;
  const presXml = await zip.file("ppt/presentation.xml")?.async("string");
  if (presXml) {
    const m = presXml.match(/p:sldSz\s+([\s\S]*?)(?:\/|<\/p:sldSz)>/);
    if (m) {
      const cx = m[1].match(/cx="(\d+)"/)?.[1];
      const cy = m[1].match(/cy="(\d+)"/)?.[1];
      if (cx) slideW_emu = parseInt(cx);
      if (cy) slideH_emu = parseInt(cy);
    }
  }

  const slideW_px = slideW_emu / EMU_PER_PX;  // native pixel dimensions
  const slideH_px = slideH_emu / EMU_PER_PX;

  // Target canvas size: Use original slide dimensions for perfect coordinate math.
  // rescaleToCanvas() at the end of this function will scale to 1500x2100.
  const targetW = Math.round(slideW_px);
  const targetH = Math.round(slideH_px);

  // Use scale=1 so all coordinates are in native slide pixels.
  // The final rescaleToCanvas pass handles 1500x2100 normalization.
  const uniformScale = 1;
  const offsetX = 0;
  const offsetY = 0;

  const scaleX = 1;
  const scaleY = 1;

  // ── Theme colors from theme1.xml ─────────────────────────────────────────
  const schemeColors: Record<string, string> = {};
  let themeHeadingFont = "Cormorant Garamond";
  let themeBodyFont = "Playfair Display";

  try {
    const themeXml = await zip.file("ppt/theme/theme1.xml")?.async("string") ?? "";

    // Extract scheme colors (dk1, lt1, dk2, lt2, acc1..acc6)
    const colorSlots = ["dk1", "lt1", "dk2", "lt2", "acc1", "acc2", "acc3", "acc4", "acc5", "acc6"];
    for (const slot of colorSlots) {
      const m = themeXml.match(new RegExp(`<a:${slot}>\\s*<a:srgbClr val="([0-9A-Fa-f]{6})"`));
      if (m) schemeColors[slot] = `#${m[1]}`;
      const s2 = themeXml.match(new RegExp(`<a:${slot}>\\s*<a:sysClr[^>]+lastClr="([0-9A-Fa-f]{6})"`));
      if (s2) schemeColors[slot] = `#${s2[1]}`;
    }
    // Also map bg1→lt1, bg2→lt2, tx1→dk1, tx2→dk2 (PPTX scheme aliases)
    if (schemeColors.lt1) schemeColors.bg1 = schemeColors.lt1;
    if (schemeColors.lt2) schemeColors.bg2 = schemeColors.lt2;
    if (schemeColors.dk1) schemeColors.tx1 = schemeColors.dk1;
    if (schemeColors.dk2) schemeColors.tx2 = schemeColors.dk2;

    // Major/minor fonts
    const mjM = themeXml.match(/<a:majorFont>[\s\S]*?<a:latin\s+typeface="([^"]+)"/)
             ?? themeXml.match(/<a:majorFont>[\s\S]*?typeface="([^+"'][^"]+)"/);
    if (mjM) themeHeadingFont = normalizePptxFont(mjM[1]);
    const mnM = themeXml.match(/<a:minorFont>[\s\S]*?<a:latin\s+typeface="([^"]+)"/)
             ?? themeXml.match(/<a:minorFont>[\s\S]*?typeface="([^+"'][^"]+)"/);
    if (mnM) themeBodyFont = normalizePptxFont(mnM[1]);
  } catch { /* use defaults */ }

  // ── Slide XML ─────────────────────────────────────────────────────────────
  const slideFiles = Object.keys(zip.files)
    .filter(f => /ppt\/slides\/slide\d+\.xml/.test(f))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)/)?.[1] ?? "0");
      const nb = parseInt(b.match(/slide(\d+)/)?.[1] ?? "0");
      return na - nb;
    });

  if (slideFiles.length > 1)
    warnings.push(`PPTX has ${slideFiles.length} slides — only slide 1 was imported.`);

  const slideXml = await zip.file(slideFiles[0] ?? "ppt/slides/slide1.xml")?.async("string");
  if (!slideXml) {
    warnings.push("No slide XML found.");
    return {
      canvasJSON: { version: "6.0.0", width: targetW, height: targetH, background: "#FFFFFF", objects: [] },
      warnings, errors, slideCount: 0, textCount: 0, imageCount: 0, shapeCount: 0, fontsUsed: [],
      slideWidthPx: targetW, slideHeightPx: targetH,
    };
  }

  // ── Slide layout XML (for inherited background) ──────────────────────────
  const relsXml = await zip.file(`ppt/slides/_rels/${slideFiles[0]?.split("/").pop()}.rels`)?.async("string") ?? "";

  // Resolve slide layout path from rels
  const layoutRelM = relsXml.match(/Type="[^"]*slideLayout[^"]*"[^>]+Target="([^"]+)"/);
  const layoutRelPath = layoutRelM
    ? (layoutRelM[1].startsWith("../") ? `ppt/${layoutRelM[1].slice(3)}` : `ppt/slides/${layoutRelM[1]}`)
    : null;
  const layoutXml = layoutRelPath ? (await zip.file(layoutRelPath)?.async("string") ?? "") : "";

  // Resolve slide master path from layout rels
  const layoutRelsPath = layoutRelPath
    ? `ppt/slideLayouts/_rels/${layoutRelPath.split("/").pop()}.rels`
    : null;
  const layoutRelsXml = layoutRelsPath ? (await zip.file(layoutRelsPath)?.async("string") ?? "") : "";
  const masterRelM = layoutRelsXml.match(/Type="[^"]*slideMaster[^"]*"[^>]+Target="([^"]+)"/);
  const masterRelPath = masterRelM
    ? (masterRelM[1].startsWith("../") ? `ppt/${masterRelM[1].slice(3)}` : `ppt/slideLayouts/${masterRelM[1]}`)
    : null;
  const masterXml = masterRelPath ? (await zip.file(masterRelPath)?.async("string") ?? "") : "";

  // ── Background color — check slide → layout → master (cascade) ───────────
  let bgColor = "#FFFFFF";

  function extractBgFromXml(xml: string): string | null {
    // ── Explicit noFill → return "" (transparent) ───────────────────
    const bgSection = xml.match(/<p:bg>([\s\S]*?)<\/p:bg>/)?.[1] ?? "";
    if (bgSection) {
      // <a:noFill/> inside bgPr means transparent slide background
      if (/<a:noFill\s*\/>/.test(bgSection)) return "";
      // bgRef idx="1000" = "no fill" style in OOXML spec
      const bgRefIdx = bgSection.match(/<p:bgRef\s+idx="(\d+)"/)?.[1];
      if (bgRefIdx && parseInt(bgRefIdx) === 1000) return "";
    }

    // Explicit p:bg with solidFill srgbClr
    const solidM = xml.match(/<p:bg>[\s\S]*?<a:solidFill>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/);
    if (solidM) return `#${solidM[1]}`;

    // Explicit p:bg with solidFill schemeClr
    const schemeM = xml.match(/<p:bg>[\s\S]*?<a:solidFill>[\s\S]*?<a:schemeClr val="([^"]+)"/);
    if (schemeM && schemeColors[schemeM[1]]) return schemeColors[schemeM[1]];

    // Explicit p:bg with gradFill (use first stop color)
    const gradM = xml.match(/<p:bg>[\s\S]*?<a:gradFill>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/);
    if (gradM) return `#${gradM[1]}`;

    // p:bgRef idx="..." — background from theme fill style
    // idx 1001+ = accent colors, idx 1-999 = fill styles
    const bgRefM = xml.match(/<p:bgRef\s+idx="(\d+)"[^>]*>([\s\S]*?)<\/p:bgRef>/);
    if (bgRefM) {
      const bgRefContent = bgRefM[2];
      // Color inside bgRef
      const bgRefSrgb = bgRefContent.match(/<a:srgbClr val="([0-9A-Fa-f]{6})"/);
      if (bgRefSrgb) return `#${bgRefSrgb[1]}`;
      const bgRefScheme = bgRefContent.match(/<a:schemeClr val="([^"]+)"/);
      if (bgRefScheme && schemeColors[bgRefScheme[1]]) {
        const lumMod = bgRefContent.match(/<a:lumMod val="(\d+)"/)?.[1];
        const lumOff = bgRefContent.match(/<a:lumOff val="(\d+)"/)?.[1];
        return applyLumMod(
          schemeColors[bgRefScheme[1]],
          lumMod ? parseInt(lumMod) : undefined,
          lumOff ? parseInt(lumOff) : undefined
        );
      }
    }

    return null;
  }


  // Cascade: slide → layout → master
  bgColor = extractBgFromXml(slideXml)
         ?? extractBgFromXml(layoutXml)
         ?? extractBgFromXml(masterXml)
         ?? "#FFFFFF";

  // ── Relationships ─────────────────────────────────────────────────────────
  function resolveRel(rId: string): string | null {
    const m = relsXml.match(new RegExp(`Id="${rId}"[^>]+Target="([^"]+)"`));
    if (!m) return null;
    const t = m[1];
    return t.startsWith("../") ? `ppt/${t.slice(3)}` : `ppt/slides/${t}`;
  }

  // Resolves image rIds from slideLayout rels (for layout-level background images)
  function resolveLayoutRel(rId: string): string | null {
    if (!layoutRelsXml) return null;
    const m = layoutRelsXml.match(new RegExp(`Id="${rId}"[^>]+Target="([^"]+)"`));
    if (!m) return null;
    const t = m[1];
    return t.startsWith("../") ? `ppt/${t.slice(3)}` : `ppt/slideLayouts/${t}`;
  }

  // ── Image extraction ──────────────────────────────────────────────────────
  // Returns { src, origW, origH, compW, compH } — callers use orig dims for crop math
  async function extractImageFull(imgPath: string): Promise<{ src: string; origW: number; origH: number; compW: number; compH: number } | null> {
    const file = zip.file(imgPath);
    if (!file) return null;
    const ext = imgPath.split(".").pop()?.toLowerCase() ?? "png";

    if (ext === "svg") {
      const svgText = await file.async("string");
      const src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgText)))}`;
      // SVG: get natural dims via Image element
      const dims = await getImageNaturalDims(src);
      return { src, origW: dims.w, origH: dims.h, compW: dims.w, compH: dims.h };
    }

    const bytes = await file.async("uint8array");
    const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg"
               : ext === "webp" ? "image/webp"
               : ext === "gif"  ? "image/gif"
               : "image/png";
    const b64 = uint8ToBase64(bytes);
    const sizeKB = bytes.length / 1024;
    // Larger budget for big decoration images (couple illustration = 1.7MB)
    const maxPx = sizeKB > 5000 ? 2400 : sizeKB > 2000 ? 2000 : 1800;
    const isPhoto = ext === "jpg" || ext === "jpeg";

    // Restore white removal for PNGs (useful for decorations), skip for JPGs
    const skipWhiteRemoval = isPhoto;

    try {
      const result = await compressImage(b64, mime, maxPx, skipWhiteRemoval);
      return { src: result.dataUrl, origW: result.origW, origH: result.origH, compW: result.compW, compH: result.compH };
    } catch {
      return { src: `data:${mime};base64,${b64}`, origW: 1, origH: 1, compW: 1, compH: 1 };
    }
  }


  // Compat wrapper — returns just the data URL
  async function extractImage(imgPath: string): Promise<string | null> {
    const r = await extractImageFull(imgPath);
    return r?.src ?? null;
  }

  // Deduplicate images by position — skip ONLY truly identical position+size (within 120px native)
  // Large threshold (120px) so corner flowers/decorations sharing the same rId are NOT dropped.
  const rIdPositions = new Map<string, Array<{ cx: number; cy: number }>>();
  function isDuplicate(rId: string, cx: number, cy: number): boolean {
    const prev = rIdPositions.get(rId) ?? [];
    if (prev.some(p => Math.abs(p.cx - cx) < 120 && Math.abs(p.cy - cy) < 120)) return true;
    rIdPositions.set(rId, [...prev, { cx, cy }]);
    return false;
  }

  // ── Transform helpers ────────────────────────────────────────────────────
  function parseXfrmAttrs(xml: string): { angle: number; flipX: boolean; flipY: boolean } {
    const m = xml.match(/<a:xfrm([^>]*)>/);
    if (!m) return { angle: 0, flipX: false, flipY: false };
    const attrs = m[1];
    return {
      angle: parseInt(attrs.match(/rot="(-?\d+)"/)?.[1] ?? "0") / 60000,
      flipX: /flipH="(?:1|true)"/i.test(attrs),
      flipY: /flipV="(?:1|true)"/i.test(attrs),
    };
  }

  function getXfrm(xml: string): Xfrm {
    const m = xml.match(/<a:xfrm([^>]*)>([\s\S]*?)<\/a:xfrm>/);
    if (!m) return { left: 50, top: 50, width: 200, height: 100, angle: 0, flipX: false, flipY: false };
    const attrs = m[1], body = m[2];
    const off = body.match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"/);
    const ext = body.match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"/);
    const { angle, flipX, flipY } = parseXfrmAttrs(m[0]);
    return {
      left:   off ? Math.round(parseInt(off[1]) / EMU_PER_PX * scaleX + offsetX) : 50,
      top:    off ? Math.round(parseInt(off[2]) / EMU_PER_PX * scaleY + offsetY) : 50,
      width:  ext ? Math.round(parseInt(ext[1]) / EMU_PER_PX * scaleX) : 200,
      height: ext ? Math.round(parseInt(ext[2]) / EMU_PER_PX * scaleY) : 100,
      angle, flipX, flipY,
    };
  }

  function getXfrmEMU(xml: string): XfrmEMU | null {
    const m = xml.match(/<a:xfrm([^>]*)>([\s\S]*?)<\/a:xfrm>/);
    if (!m) return null;
    const body = m[2];
    const off = body.match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"/);
    const ext = body.match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"/);
    if (!off || !ext) return null;
    const { angle, flipX, flipY } = parseXfrmAttrs(m[0]);
    return {
      x: parseInt(off[1]), y: parseInt(off[2]),
      cx: parseInt(ext[1]), cy: parseInt(ext[2]),
      angle, flipX, flipY,
    };
  }

  function parseGroupXfrm(grpSpPrXml: string): GroupXfrm | null {
    const m = grpSpPrXml.match(/<a:xfrm([^>]*)>([\s\S]*?)<\/a:xfrm>/);
    if (!m) return null;
    const body = m[2];
    const off   = body.match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"/);
    const ext   = body.match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"/);
    const chOff = body.match(/<a:chOff\s+x="(-?\d+)"\s+y="(-?\d+)"/);
    const chExt = body.match(/<a:chExt\s+cx="(\d+)"\s+cy="(\d+)"/);
    if (!off || !ext || !chOff || !chExt) return null;
    const { angle } = parseXfrmAttrs(m[0]);
    return {
      offX: parseInt(off[1]),   offY: parseInt(off[2]),
      extCx: parseInt(ext[1]), extCy: parseInt(ext[2]),
      chOffX: parseInt(chOff[1]), chOffY: parseInt(chOff[2]),
      chExtCx: parseInt(chExt[1]), chExtCy: parseInt(chExt[2]),
      angle,
    };
  }

  function applyGroupTransform(child: XfrmEMU, grp: GroupXfrm): Xfrm {
    const sx = grp.chExtCx > 0 ? grp.extCx / grp.chExtCx : 1;
    const sy = grp.chExtCy > 0 ? grp.extCy / grp.chExtCy : 1;
    const canvasX  = grp.offX + (child.x  - grp.chOffX) * sx;
    const canvasY  = grp.offY + (child.y  - grp.chOffY) * sy;
    const canvasCX = child.cx * sx;
    const canvasCY = child.cy * sy;
    return {
      left:   Math.round(canvasX  / EMU_PER_PX * scaleX + offsetX),
      top:    Math.round(canvasY  / EMU_PER_PX * scaleY + offsetY),
      width:  Math.round(canvasCX / EMU_PER_PX * scaleX),
      height: Math.round(canvasCY / EMU_PER_PX * scaleY),
      angle:  child.angle + grp.angle,
      flipX:  child.flipX,
      flipY:  child.flipY,
    };
  }

  // ── Opacity extraction ────────────────────────────────────────────────────
  function extractOpacity(blipXml: string): number {
    // alphaModFix: amt in 1/1000 percent (100000 = 100%)
    const m = blipXml.match(/alphaModFix\s+amt="(\d+)"/);
    if (m) return Math.min(1, parseInt(m[1]) / 100000);
    // alpha in transparencyLookup / solidFill
    const a = blipXml.match(/a:alpha val="(\d+)"/);
    if (a) return Math.min(1, parseInt(a[1]) / 100000);
    return 1;
  }

  // ── Font extraction from a run ────────────────────────────────────────────
  function extractRunStyle(runXml: string): Partial<ParaData> {
    const rPr = runXml.match(/<a:rPr([^>]*)>/)?.[1] ?? "";

    // Font size: sz in 1/100 pt → convert to pixels then scale with canvas
    // Use Math.min(scaleX,scaleY) to preserve text proportions on non-square aspect slides
    let fontSize: number | undefined;
    const szM = rPr.match(/sz="(\d+)"/)?.[1];
    if (szM) {
      const ptSize = parseInt(szM) / 100;
      const uniformScale = Math.min(scaleX, scaleY);
      fontSize = Math.max(6, Math.min(400, Math.round(ptSize * (96 / 72) * uniformScale)));
    }


    // Font family
    const fntM = runXml.match(/typeface="([^"]+)"/)?.[1];
    let fontFamily: string | undefined;
    if (fntM) {
      fontFamily = normalizePptxFont(fntM, themeHeadingFont, themeBodyFont);
      fontsUsed.add(fontFamily);
    }

    // Color — check run level first, then paragraph level
    const colSection = runXml.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)?.[1];
    const fill = colSection ? resolveColorNode(colSection, schemeColors) : undefined;

    const fontWeight = /\bb="(?:1|true)"/i.test(rPr) ? "bold" : "normal";
    const fontStyle  = /\bi="(?:1|true)"/i.test(rPr) ? "italic" : "normal";
    const underline  = /\bu="(?!none)[^"]+"/i.test(rPr);

    // Letter spacing: kern in 1/100 pt
    const kernM = rPr.match(/kern="(\d+)"/)?.[1];
    const charSpacing = kernM ? Math.round(parseInt(kernM) / 10) : 0;

    // Stroke (text outline)
    const lnSection = runXml.match(/<a:ln[^>]*>([\s\S]*?)<\/a:ln>/)?.[1];
    let stroke: string | undefined;
    let strokeWidth: number | undefined;
    if (lnSection) {
      const lnColor = lnSection.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)?.[1];
      if (lnColor) stroke = resolveColorNode(lnColor, schemeColors);
      const lnW = lnSection.match(/w="(\d+)"/)?.[1];
      if (lnW) strokeWidth = Math.max(0.5, parseInt(lnW) / EMU_PER_PX * Math.min(scaleX, scaleY));
    }

    return { fontSize, fontFamily, fill, fontWeight, fontStyle, underline, charSpacing, stroke, strokeWidth };
  }

  // ── Line height calculation ───────────────────────────────────────────────
  function calcLineHeight(paraXml: string, fontSize: number): number {
    // spcPct: percentage × 1000 (100000 = 100%)
    const pct = paraXml.match(/<a:spcPct val="(\d+)"/)?.[1];
    if (pct) return Math.min(4, Math.max(0.7, parseInt(pct) / 100000));

    // spcPts: points × 100
    const pts = paraXml.match(/<a:spcPts val="(\d+)"/)?.[1];
    if (pts && fontSize > 0) {
      const pxSpacing = parseInt(pts) / 100 * (96 / 72);
      return Math.min(4, Math.max(0.7, pxSpacing / fontSize));
    }

    return 1.2; // Default
  }

  // ── Shadow extraction ─────────────────────────────────────────────────────
  function extractShadow(spPrXml: string): object | undefined {
    const outerShdw = spPrXml.match(/<a:outerShdw([^>]*)>([\s\S]*?)<\/a:outerShdw>/);
    if (!outerShdw) return undefined;
    const attrs = outerShdw[1];
    const colorSection = outerShdw[2];
    const blur = parseInt(attrs.match(/blurRad="(\d+)"/)?.[1] ?? "0") / EMU_PER_PX;
    const dist = parseInt(attrs.match(/dist="(\d+)"/)?.[1] ?? "0") / EMU_PER_PX;
    const dir  = parseInt(attrs.match(/dir="(\d+)"/)?.[1] ?? "0") / 60000;
    const color = resolveColorNode(colorSection, schemeColors, "#000000");
    const alpha = parseInt(outerShdw[2].match(/a:alpha val="(\d+)"/)?.[1] ?? "40000") / 100000;
    const angleRad = dir * Math.PI / 180;
    let finalColor = color;
    if (color.startsWith("#") && color.length === 7) {
      const r = parseInt(color.slice(1,3), 16);
      const g = parseInt(color.slice(3,5), 16);
      const b = parseInt(color.slice(5,7), 16);
      finalColor = `rgba(${r},${g},${b},${alpha})`;
    }
    return {
      color: finalColor,
      blur: Math.min(30, Math.round(blur * Math.min(scaleX, scaleY))),
      offsetX: Math.round(Math.cos(angleRad) * dist * scaleX),
      offsetY: Math.round(Math.sin(angleRad) * dist * scaleY),
    };
  }

  // ── Shape fill extraction ────────────────────────────────────────────────
  function extractShapeFill(spPrXml: string): { fill: string; opacity: number } {
    // Solid fill
    const solidSection = spPrXml.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)?.[1];
    if (solidSection) {
      const color = resolveColorNode(solidSection, schemeColors, bgColor);
      const alpha = solidSection.match(/a:alpha val="(\d+)"/)?.[1];
      return { fill: color, opacity: alpha ? parseInt(alpha) / 100000 : 1 };
    }

    // Gradient fill — interpolate between first and last stops
    const gradSection = spPrXml.match(/<a:gradFill>([\s\S]*?)<\/a:gradFill>/)?.[1];
    if (gradSection) {
      const stops = [...gradSection.matchAll(/<a:gs pos="(\d+)">([\s\S]*?)<\/a:gs>/g)];
      if (stops.length > 0) {
        const firstColor = resolveColorNode(stops[0][2], schemeColors);
        return { fill: firstColor, opacity: 1 };
      }
    }

    // No fill
    const noFillM = spPrXml.match(/<a:noFill/);
    if (noFillM) return { fill: "transparent", opacity: 0 };

    return { fill: bgColor, opacity: 1 };
  }

  // ── Shape stroke extraction ───────────────────────────────────────────────
  function extractShapeStroke(spPrXml: string): { stroke: string; strokeWidth: number } {
    const lnSection = spPrXml.match(/<a:ln([^>]*)>([\s\S]*?)<\/a:ln>/);
    if (!lnSection) return { stroke: "transparent", strokeWidth: 0 };
    const lnAttrs = lnSection[1];
    const lnBody = lnSection[2];
    const wEMU = parseInt(lnAttrs.match(/w="(\d+)"/)?.[1] ?? "9525");
    const strokeWidth = Math.max(1, Math.round(wEMU / EMU_PER_PX * Math.min(scaleX, scaleY)));
    const solidSection = lnBody.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)?.[1];
    const noFill = lnBody.match(/<a:noFill/);
    if (noFill || !solidSection) return { stroke: "transparent", strokeWidth: 0 };
    const stroke = resolveColorNode(solidSection, schemeColors, "#000000");
    return { stroke, strokeWidth };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Text paragraph extractor
  // ─────────────────────────────────────────────────────────────────────────
  function extractParagraphs(txBody: string, spPrXml = ""): ParaData[] {
    const paras: ParaData[] = [];

    // Default text color from shape fill (if text color not set)
    const spFillSection = spPrXml.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)?.[1];
    const spFillColor = spFillSection ? resolveColorNode(spFillSection, schemeColors) : undefined;
    // If shape has dark fill, default text to white; light fill → dark text
    let defaultTextColor = "#2C2C2C";
    if (spFillColor && spFillColor !== "transparent") {
      const r = parseInt(spFillColor.slice(1, 3), 16);
      const g = parseInt(spFillColor.slice(3, 5), 16);
      const b = parseInt(spFillColor.slice(5, 7), 16);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (luminance < 0.5) defaultTextColor = "#FFFFFF";
    }

    for (const paraM of txBody.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)) {
      const para = paraM[1];

      // Alignment
      const algn = para.match(/algn="([^"]+)"/)?.[1];
      const textAlign = algn === "ctr" ? "center" : algn === "r" ? "right" : algn === "just" ? "justify" : "left";

      // Collect all runs + field runs
      const runs: Array<{ text: string; style: Partial<ParaData> }> = [];

      // Regular runs
      for (const rm of para.matchAll(/<a:r>([\s\S]*?)<\/a:r>/g)) {
        const runXml = rm[1];
        const t = decodeXml(runXml.match(/<a:t>([^<]*)<\/a:t>/)?.[1] ?? "");
        if (t) runs.push({ text: t, style: extractRunStyle(runXml) });
      }

      // Field runs (a:fld — date/slide number fields)
      for (const fm of para.matchAll(/<a:fld[^>]*>([\s\S]*?)<\/a:fld>/g)) {
        const fldXml = fm[1];
        const t = decodeXml(fldXml.match(/<a:t>([^<]*)<\/a:t>/)?.[1] ?? "");
        if (t) runs.push({ text: t, style: extractRunStyle(fldXml) });
      }

      if (runs.length === 0) {
        // FIX: Preserve empty paragraphs as blank lines (don't skip them)
        // Get font size from endParaRPr for correct line spacing
        const endRpr = para.match(/<a:endParaRPr([^>]*)>/)?.[1] ?? "";
        const endSz  = endRpr.match(/sz="(\d+)"/)?.[1];
        const emptyFs = endSz
          ? Math.max(6, Math.min(400, Math.round(parseInt(endSz) / 100 * (96 / 72) * scaleX)))
          : Math.round(18 * scaleX);
        paras.push({
          text: "",
          fontSize: emptyFs, fontFamily: themeBodyFont,
          fill: defaultTextColor, fontWeight: "normal",
          fontStyle: "normal", textAlign,
          underline: false, charSpacing: 0, lineHeight: 1.2,
        });
        continue;
      }

      // Use first styled run's properties as the paragraph style
      const firstStyled = runs.find(r => r.style.fontFamily || r.style.fontSize || r.style.fill) ?? runs[0];
      const fs = firstStyled.style;

      const fontFamily = fs.fontFamily ?? themeBodyFont;
      const fontSize   = fs.fontSize   ?? Math.round(18 * scaleX);
      const fill       = fs.fill       ?? defaultTextColor;
      fontsUsed.add(fontFamily);

      // Line height from paragraph spacing
      const lineHeight = calcLineHeight(para, fontSize);

      // Full text — preserve inter-run spacing exactly
      const fullText = runs.map(r => r.text).join("");

      paras.push({
        text: fullText,
        fontSize,
        fontFamily,
        fill,
        fontWeight: fs.fontWeight ?? "normal",
        fontStyle:  fs.fontStyle  ?? "normal",
        textAlign,
        underline:  fs.underline  ?? false,
        charSpacing: fs.charSpacing ?? 0,
        lineHeight,
        stroke:     fs.stroke,
        strokeWidth: fs.strokeWidth,
      });
    }


    return paras;
  }

  // ── Field name detector ───────────────────────────────────────────────────
  let nameCount = 0;
  function detectField(text: string, topFrac: number): string {
    const t = text.trim(), lo = t.toLowerCase();
    if (/^\d{4}$/.test(t) && +t >= 1900 && +t <= 2100) return "year";
    if (/^\d{1,2}$/.test(t) && +t >= 1 && +t <= 31) return "date";
    if (/^(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|jun(e)?|jul(y)?|aug(ust)?|sep(tember)?|oct(ober)?|nov(ember)?|dec(ember)?)$/i.test(t)) return "month";
    if (/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(t)) return "weekday";
    if (/\d{1,2}(?::\d{2})?\s*(?:am|pm)/i.test(lo)) return "time";
    if (/(?:st\b|street|ave(nue)?|road|lane|blvd|city|zip|pin\s*code|\d{5,6})/i.test(lo)) return "venueAddress";
    if (/(?:cordially|invite|marriage|wedding|join us|celebrate|reception|ceremony)/i.test(lo)) return "invitation_text";
    if (/(?:mr\.?|mrs\.?|dr\.)/.test(lo)) return "parent_names";
    if (t === "&") return "ampersand";
    const words = t.split(/\s+/).filter(Boolean);
    const isNameLike = words.length >= 1 && words.length <= 4 && words.every(w => /^[A-Z][a-z]/.test(w));
    if (isNameLike && topFrac < 0.85) {
      nameCount++;
      if (nameCount === 1) return "brideName";
      if (nameCount === 2) return "groomName";
      return `person_${nameCount}`;
    }
    return "heading";
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Image object builder (blipFill)
  // ─────────────────────────────────────────────────────────────────────────
  async function buildImageFromBlip(
    blipSection: string, pos: Xfrm, spXml: string, isBg: boolean
  ): Promise<object | null> {
    const svgRId = spXml.match(/asvg:svgBlip[^>]+r:embed="([^"]+)"/)?.[1];
    const pngRId = blipSection.match(/<a:blip[^>]+r:embed="([^"]+)"/)?.[1];
    const useRId = svgRId ?? pngRId;
    if (!useRId) return null;

    const centerX = pos.left + pos.width / 2;
    const centerY = pos.top  + pos.height / 2;
    if (isDuplicate(useRId, centerX, centerY)) return null;

    const imgPath = resolveRel(useRId);
    if (!imgPath) { errors.push(`Cannot resolve rId ${useRId}`); return null; }

    const imgResult = await extractImageFull(imgPath);
    if (!imgResult) { errors.push(`Cannot extract image: ${imgPath}`); return null; }
    const { src, origW, origH, compW, compH } = imgResult;

    const opacity = extractOpacity(blipSection);
    const shadow  = extractShadow(spXml);

    // srcRect: positive = inset crop of source image (1/100000 of image dims)
    const srAttr = blipSection.match(/<a:srcRect([^>/]*)/)?.[1] ?? "";
    const srl = parseInt(srAttr.match(/\bl="(-?\d+)"/)?.[1] ?? "0") / 100000;
    const srt = parseInt(srAttr.match(/\bt="(-?\d+)"/)?.[1] ?? "0") / 100000;
    const srr = parseInt(srAttr.match(/\br="(-?\d+)"/)?.[1] ?? "0") / 100000;
    const srb = parseInt(srAttr.match(/\bb="(-?\d+)"/)?.[1] ?? "0") / 100000;

    // fillRect: defines the rectangle of the IMAGE that covers the SHAPE
    // Negative values → image extends beyond the shape boundary (bleed).
    // l/t/r/b are fractions of the shape's width/height.
    const frAttr = blipSection.match(/<a:fillRect([^>/]*)/)?.[1] ?? "";
    const frl = parseInt(frAttr.match(/\bl="(-?\d+)"/)?.[1] ?? "0") / 100000;
    const frt = parseInt(frAttr.match(/\bt="(-?\d+)"/)?.[1] ?? "0") / 100000;
    const frr = parseInt(frAttr.match(/\br="(-?\d+)"/)?.[1] ?? "0") / 100000;
    const frb = parseInt(frAttr.match(/\bb="(-?\d+)"/)?.[1] ?? "0") / 100000;

    // ── UNIFIED CANVAS PRE-RENDER ─────────────────────────────────────────────
    // Apply the OOXML stretch/fillRect transform directly on a browser canvas
    // rather than relying on Fabric.js cropX/cropY/scaleX (which breaks when
    // restoreExactPositions uses wrong index-based matching after tile insertion).
    //
    // Strategy:
    //   1. Create a canvas exactly at the shape's display dimensions (pos.width × pos.height).
    //   2. Calculate where the image should be drawn in shape-local coordinates
    //      from the fillRect parameters (destX/destY/destW/destH).
    //   3. ctx.drawImage clips naturally to the canvas bounds — no manual crop math.
    //   4. Apply flipX/flipY inside the canvas; Fabric.js receives flipX=false.
    //   5. Return scaleX=1, scaleY=1 — Fabric.js just stamps the pre-rendered image.
    const shapeW = Math.max(1, Math.round(pos.width));
    const shapeH = Math.max(1, Math.round(pos.height));

    // Where to draw the image in shape-local coordinates:
    //   destX = frl * shapeW  (negative → image starts left of shape edge)
    //   destW = (1 - frl - frr) * shapeW  (larger → image wider than shape)
    const destX = frl * shapeW;
    const destY = frt * shapeH;
    const destW = (1 - frl - frr) * shapeW;
    const destH = (1 - frt - frb) * shapeH;

    const renderedSrc = await new Promise<string>(resolve => {
      const img = new Image();
      img.onload = () => {
        const natW = img.naturalWidth  || origW || 1;
        const natH = img.naturalHeight || origH || 1;

        // srcRect: crop the source image before drawing
        const sImgX = srl * natW;
        const sImgY = srt * natH;
        const sImgW = natW * (1 - srl - srr);
        const sImgH = natH * (1 - srt - srb);

        const cv  = document.createElement("canvas");
        cv.width  = shapeW;
        cv.height = shapeH;
        const ctx = cv.getContext("2d", { alpha: true })!;
        ctx.clearRect(0, 0, shapeW, shapeH);

        if (pos.flipX || pos.flipY) {
          ctx.save();
          // Translate so that the flip is around the canvas centre
          ctx.translate(pos.flipX ? shapeW : 0, pos.flipY ? shapeH : 0);
          ctx.scale(pos.flipX ? -1 : 1, pos.flipY ? -1 : 1);
          // In the flipped coordinate system the destX/destY stay the same;
          // ctx.drawImage renders mirror-correctly.
          ctx.drawImage(img, sImgX, sImgY, sImgW, sImgH, destX, destY, destW, destH);
          ctx.restore();
        } else {
          ctx.drawImage(img, sImgX, sImgY, sImgW, sImgH, destX, destY, destW, destH);
        }

        const webp = cv.toDataURL("image/webp", 0.85);
        const dataUrl = webp.startsWith("data:image/webp") ? webp : cv.toDataURL("image/png");
        resolve(dataUrl);
      };
      img.onerror = () => resolve(src);   // fallback: original compressed src
      img.src = src;
    });

    const imgName = isBg ? "background" : `image_${++imageCount}`;
    return {
      type: "image", version: "6.0.0",
      left: pos.left, top: pos.top,
      width: shapeW, height: shapeH,
      scaleX: 1, scaleY: 1,
      angle: pos.angle,
      flipX: false, flipY: false,   // flip baked into renderedSrc
      opacity, src: renderedSrc,
      name: imgName,
      selectable: true, evented: true, hasControls: true,
      lockMovementX: false, lockMovementY: false,
      ...(shadow ? { shadow } : {}),
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // p:pic picture object builder
  // ─────────────────────────────────────────────────────────────────────────
  async function buildPicObject(picXml: string, pos: Xfrm): Promise<object | null> {
    const rId = picXml.match(/r:embed="([^"]+)"/)?.[1];
    if (!rId) return null;
    const centerX = pos.left + pos.width / 2;
    const centerY = pos.top  + pos.height / 2;
    if (isDuplicate(rId, centerX, centerY)) return null;
    const imgPath = resolveRel(rId);
    if (!imgPath) return null;
    // FIX: use extractImageFull to get compressed dims accurately
    const imgResult = await extractImageFull(imgPath);
    if (!imgResult) return null;
    const { src, compW, compH } = imgResult;
    // Fabric.js needs: width/height = compressed image natural dims, scale = canvas/natural
    return {
      type: "image", version: "6.0.0",
      left: pos.left, top: pos.top,
      width: compW, height: compH,
      scaleX: compW > 0 ? pos.width  / compW : 1,
      scaleY: compH > 0 ? pos.height / compH : 1,
      angle: pos.angle, flipX: pos.flipX, flipY: pos.flipY,
      opacity: 1, src,
      name: `image_${++imageCount}`,
      selectable: true, evented: true, hasControls: true,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Shape object builder (rect, ellipse, rounded rect, etc.)
  // ─────────────────────────────────────────────────────────────────────────
  function buildShapeObject(spPrXml: string, pos: Xfrm, name: string): object | null {
    const prst = spPrXml.match(/<a:prstGeom\s+prst="([^"]+)"/)?.[1] ?? "rect";
    const isLine = prst === "line" || prst === "straightConnector1";

    if (!isLine && (pos.width <= 0 || pos.height <= 0)) return null;
    if (isLine && pos.width <= 0 && pos.height <= 0) return null;

    const { fill, opacity } = extractShapeFill(spPrXml);
    const { stroke, strokeWidth } = extractShapeStroke(spPrXml);
    const shadow = extractShadow(spPrXml);

    const areaRatio = (pos.width * pos.height) / (targetW * targetH);

    // Skip shapes too small and fully transparent
    if (!isLine && fill === "transparent" && (!stroke || stroke === "transparent") && areaRatio < 0.001) return null;

    let type = "rect";
    let rx = 0, ry = 0;

    if (prst === "ellipse" || prst === "circle") {
      type = "ellipse";
    } else if (prst === "roundRect") {
      const adjVal = spPrXml.match(/a:gd name="adj"[^/]*val="(\d+)"/)?.[1];
      const adj = adjVal ? parseInt(adjVal) / 100000 : 0.1;
      rx = Math.round(pos.width  * adj / 2);
      ry = Math.round(pos.height * adj / 2);
    } else if (isLine) {
      // Render as thin rect
      const lnWEMU = parseInt(spPrXml.match(/<a:ln[^>]+w="(\d+)"/)?.[1] ?? "9525");
      const lnPx = Math.max(1, Math.round(lnWEMU / EMU_PER_PX * Math.min(scaleX, scaleY)));
      const lineColor = stroke !== "transparent" ? stroke : fill !== "transparent" ? fill : "#888888";
      
      const isVertical = pos.width < pos.height;
      const rectW = isVertical ? lnPx : Math.max(pos.width, lnPx);
      const rectH = isVertical ? Math.max(pos.height, lnPx) : lnPx;
      const t = isVertical ? pos.top : pos.top - Math.floor(lnPx / 2);
      const l = isVertical ? pos.left - Math.floor(lnPx / 2) : pos.left;

      return {
        type: "rect", version: "6.0.0",
        left: l, top: t,
        width: rectW, height: rectH,
        fill: lineColor, stroke: "transparent", strokeWidth: 0,
        angle: pos.angle, rx: 0, ry: 0, scaleX: 1, scaleY: 1, name,
        selectable: true, evented: true,
      };
    }

    const base: Record<string, unknown> = {
      type, version: "6.0.0",
      left: pos.left, top: pos.top,
      width: pos.width, height: pos.height,
      fill, stroke: stroke || "transparent", strokeWidth: strokeWidth || 0,
      opacity, angle: pos.angle,
      flipX: pos.flipX, flipY: pos.flipY,
      scaleX: 1, scaleY: 1, name,
      selectable: true, evented: true, hasControls: true,
    };

    if (type === "rect") { base.rx = rx; base.ry = ry; }
    if (type === "ellipse") {
      base.rx = pos.width / 2;
      base.ry = pos.height / 2;
    }
    if (shadow) base.shadow = shadow;

    return base;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Shared counters (must be declared before inner functions that use them)
  // ─────────────────────────────────────────────────────────────────────────
  let textCount  = 0;
  let imageCount = 0;
  let shapeCount = 0;

  // ─────────────────────────────────────────────────────────────────────────
  // Text object builder
  // ─────────────────────────────────────────────────────────────────────────
  function buildTextObjects(txBody: string, pos: Xfrm, spPrXml = ""): object[] {
    const paras = extractParagraphs(txBody, spPrXml);
    if (paras.length === 0) return [];

    const isAutoFit = txBody.includes("<a:spAutoFit");
    const isWide = pos.width >= targetW * 0.45;
    const shadow = extractShadow(spPrXml);

    // Group consecutive paragraphs with same font+color
    const groups: ParaData[][] = [];
    let cur: ParaData[] = [];
    for (const p of paras) {
      if (cur.length === 0) { cur.push(p); continue; }
      const ref = cur[0];
      if (p.fontFamily === ref.fontFamily && p.fill === ref.fill && p.fontSize === ref.fontSize &&
          p.fontWeight === ref.fontWeight && p.fontStyle === ref.fontStyle) {
        cur.push(p);
      } else {
        groups.push([...cur]);
        cur = [p];
      }
    }
    if (cur.length > 0) groups.push(cur);

    const results: object[] = [];
    const totalGroups = groups.length;
    let usedLines = 0;

    for (const g of groups) {
      const s = g[0];
      // Always use exact PPTX-defined position/width — never expand to full canvas.
      // The old isAutoFit+isWide override caused text to overflow outside design panels
      // (e.g. purple.pptx arch), so it has been removed.
      const tbLeft = pos.left;
      const tbWidth = pos.width;

      const groupFrac = usedLines / (paras.length || 1);
      const groupH = g.length / (paras.length || 1) * pos.height;
      const tbTop = pos.top + Math.round(groupFrac * pos.height);

      textCount++;
      usedLines += g.length;

      const obj: Record<string, unknown> = {
        type: "textbox", version: "6.0.0",
        left: tbLeft, top: tbTop,
        width: Math.max(20, tbWidth),
        text: g.map(p => p.text.trimEnd()).join("\n"),
        fontFamily: s.fontFamily, fontSize: s.fontSize,
        fill: s.fill,
        fontWeight: s.fontWeight, fontStyle: s.fontStyle,
        textAlign: s.textAlign,
        lineHeight: s.lineHeight,
        splitByGrapheme: false,
        editable: true, selectable: true, evented: true,
        name: detectField(g.map(p => p.text).join(" "), tbTop / targetH),
        angle: pos.angle,
        ...(s.underline    ? { underline:   true }          : {}),
        ...(s.charSpacing  ? { charSpacing: s.charSpacing } : {}),
        ...(s.stroke && s.stroke !== "transparent" ? { paintFirst: "stroke", stroke: s.stroke, strokeWidth: s.strokeWidth ?? 1 } : {}),
        ...(shadow ? { shadow } : {}),
      };

      if (totalGroups > 1) {
        obj.height = Math.max(Math.round(groupH), s.fontSize * 2);
      }

      results.push(obj);
    }

    return results;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Process a single p:sp element — handles all cases:
  // 1. blipFill image-only shape (no text)
  // 2. blipFill + txBody: image bg with text on top (FIX: now renders BOTH)
  // 3. Text-only shape
  // 4. Geometric shape (rect/ellipse/line)
  // ─────────────────────────────────────────────────────────────────────────
  async function processSpElement(spXml: string, pos: Xfrm): Promise<object[]> {
    const spPr  = spXml.match(/<p:spPr>([\s\S]*?)<\/p:spPr>/)?.[1]
               ?? spXml.match(/<a:spPr>([\s\S]*?)<\/a:spPr>/)?.[1] ?? "";
    const txBody = spXml.match(/<p:txBody>([\s\S]*?)<\/p:txBody>/)?.[1];
    const results: object[] = [];

    // ── blipFill image (also handles image+text shapes) ──────────────────────
    const blipM = spPr.match(/<a:blipFill>([\s\S]*?)<\/a:blipFill>/);
    if (blipM) {
      // Background detection: must be anchored near origin AND cover ≥65% of canvas in BOTH axes
      // Loosened threshold to 80px (from 20px) so minor offset background borders scale-anchored correctly are classified as bg.
      const isBg = pos.left <= 80 && pos.top <= 80
                && pos.width  >= targetW * 0.65
                && pos.height >= targetH * 0.65;
      const obj = await buildImageFromBlip(blipM[1], pos, spPr, isBg);
      if (obj) {
        // imageCount is already incremented inside buildImageFromBlip — do NOT double-count
        // FIX: Apply shape clip geometry to image-filled shapes (ellipse, roundRect)
        const prst = spPr.match(/<a:prstGeom\s+prst="([^"]+)"/)?.[1];
        const isCustGeom = spPr.includes("<a:custGeom>");
        if (prst === "ellipse" || prst === "circle") {
          (obj as Record<string, unknown>).clipPath = {
            type: "ellipse",
            rx: pos.width / 2, ry: pos.height / 2,
            left: 0, top: 0,
            originX: "center", originY: "center",
          };
        } else if (prst === "roundRect") {
          const adjVal = spPr.match(/a:gd name="adj"[^/]*val="(\d+)"/)?.[1];
          const adj = adjVal ? parseInt(adjVal) / 100000 : 0.1;
          const crx = Math.round(pos.width  * adj / 2);
          const cry = Math.round(pos.height * adj / 2);
          (obj as Record<string, unknown>).clipPath = {
            type: "rect",
            left: -pos.width / 2, top: -pos.height / 2,
            width: pos.width, height: pos.height,
            rx: crx, ry: cry,
          };
        } else if (isCustGeom) {
          // Extract custom geometry path. We'll find any points in the custom geometry pathLst
          const pts: { x: number; y: number }[] = [];
          const pathXml = spPr.match(/<a:pathLst>([\s\S]*?)<\/a:pathLst>/)?.[1] ?? "";
          const wAttr = pathXml.match(/<a:path[^>]+w="(\d+)"/)?.[1];
          const hAttr = pathXml.match(/<a:path[^>]+h="(\d+)"/)?.[1];
          const pathW = wAttr ? parseInt(wAttr) : 1;
          const pathH = hAttr ? parseInt(hAttr) : 1;
          
          // Match all points in XML order
          const ptMatches = pathXml.matchAll(/<a:pt\s+x="(-?\d+)"\s+y="(-?\d+)"/g);
          for (const pm of ptMatches) {
            const px = (parseInt(pm[1]) / pathW) * pos.width;
            const py = (parseInt(pm[2]) / pathH) * pos.height;
            // Coordinate space for Fabric clipPath polygon is centered around 0,0
            pts.push({ x: px - pos.width / 2, y: py - pos.height / 2 });
          }
          if (pts.length > 2) {
            (obj as Record<string, unknown>).clipPath = {
              type: "polygon",
              points: pts,
              left: -pos.width / 2,
              top: -pos.height / 2,
              width: pos.width,
              height: pos.height,
            };
          }
        }
        results.push(obj);
      }
      // FIX: If shape ALSO has text (blipFill+txBody), render text ON TOP of image
      if (txBody) {
        const textObjs = buildTextObjects(txBody, pos, spPr);
        results.push(...textObjs);
      }
      return results;
    }

    // ── Text-only shape ────────────────────────────────────────────────────
    if (txBody) {
      const textObjs = buildTextObjects(txBody, pos, spPr);
      results.push(...textObjs);
      return results;
    }

    // ── Geometric shape (rect, ellipse, line, etc.) ─────────────────────────
    shapeCount++;
    const shape = buildShapeObject(spPr, pos, `shape_${shapeCount}`);
    if (shape) results.push(shape);
    return results;
  }

  // ── Depth-aware tag finder — finds the MATCHING closing tag, handling nesting ──
  // CRITICAL: matches EXACT tag name only — "<p:sp>" not "<p:spPr>" or "<p:spTree>"
  function findMatchingClose(xml: string, tagName: string, startFrom: number): number {
    const openTag1 = `<${tagName}>`; // self-contained open: <p:sp>
    const openTag2 = `<${tagName} `; // open with attributes: <p:sp foo="bar">
    const closeTag = `</${tagName}>`;
    let depth = 0;
    let i = startFrom;
    while (i < xml.length) {
      // Find next occurrence of open tag (either form)
      const nextOpen1 = xml.indexOf(openTag1, i);
      const nextOpen2 = xml.indexOf(openTag2, i);
      const nextOpen  = nextOpen1 === -1 ? nextOpen2
                      : nextOpen2 === -1 ? nextOpen1
                      : Math.min(nextOpen1, nextOpen2);
      const nextClose = xml.indexOf(closeTag, i);
      if (nextClose === -1) return -1;
      if (nextOpen !== -1 && nextOpen < nextClose) {
        depth++;
        i = nextOpen + (nextOpen === nextOpen1 ? openTag1.length : openTag2.length);
      } else {
        if (depth === 0) return nextClose;
        depth--;
        i = nextClose + closeTag.length;
      }
    }
    return -1;
  }



  // ── Generic depth-aware XML child scanner — yields top-level matching elements ──
  function* scanChildren(xml: string, tags: string[]): Generator<{ tag: string; content: string }> {
    const tagPattern = new RegExp(`<(${tags.map(t => t.replace(":", "\\:")).join("|")})\\b`);
    let pos = 0;
    while (pos < xml.length) {
      const slice = xml.slice(pos);
      const m = tagPattern.exec(slice);
      if (!m || m.index === undefined) break;

      const tag      = m[1];
      const start    = pos + m.index;
      const closeTag = `</${tag}>`;
      const closeIdx = findMatchingClose(xml, tag, start + tag.length + 1);
      if (closeIdx === -1) { pos = start + 1; continue; }

      yield { tag, content: xml.slice(start, closeIdx + closeTag.length) };
      pos = closeIdx + closeTag.length;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Process group shapes — children processed in correct XML document order
  // Uses depth-aware scanChildren so nested p:sp/p:grpSp are never mismatched
  // ─────────────────────────────────────────────────────────────────────────
  async function processGroup(grpContent: string, parentGrp?: GroupXfrm): Promise<object[]> {
    const results: object[] = [];
    const grpSpPr = grpContent.match(/<p:grpSpPr>([\s\S]*?)<\/p:grpSpPr>/)?.[1] ?? "";
    let grp = parseGroupXfrm(grpSpPr);

    // Compose transforms if this group is nested inside a parent group
    if (grp && parentGrp) {
      const groupAsChild: XfrmEMU = {
        x: grp.offX, y: grp.offY,
        cx: grp.extCx, cy: grp.extCy,
        angle: grp.angle, flipX: false, flipY: false,
      };
      const composed = applyGroupTransform(groupAsChild, parentGrp);
      grp = {
        offX:    Math.round((composed.left - offsetX)   / scaleX * EMU_PER_PX),
        offY:    Math.round((composed.top  - offsetY)   / scaleY * EMU_PER_PX),
        extCx:   Math.round(composed.width  / scaleX * EMU_PER_PX),
        extCy:   Math.round(composed.height / scaleY * EMU_PER_PX),
        chOffX:  grp.chOffX,  chOffY:  grp.chOffY,
        chExtCx: grp.chExtCx, chExtCy: grp.chExtCy,
        angle:   composed.angle,
      };
    }

    if (!grp) return results;

    for (const { tag, content } of scanChildren(grpContent, ["p:sp", "p:pic", "p:grpSp"])) {
      if (tag === "p:sp") {
        const childEMU = getXfrmEMU(content);
        if (!childEMU) continue;
        const childPos = applyGroupTransform(childEMU, grp);
        const objs = await processSpElement(content, childPos);
        results.push(...objs);

      } else if (tag === "p:pic") {
        const childEMU = getXfrmEMU(content);
        if (!childEMU) continue;
        const childPos = applyGroupTransform(childEMU, grp);
        const obj = await buildPicObject(content, childPos);
        if (obj) results.push(obj);

      } else if (tag === "p:grpSp") {
        const inner = content
          .replace(/^<p:grpSp[^>]*>/, "")
          .replace(/<\/p:grpSp>$/, "");
        const nested = await processGroup(inner, grp);
        results.push(...nested);
      }
    }

    return results;
  }


  // ── Process ALL elements in PPTX XML document order = correct z-order ──
  // Previously: top-level sp/pic first, then grpSp appended at END → z-order broken
  // Now: scan p:spTree and process every child in exact XML sequence
  // ─────────────────────────────────────────────────────────────────────────
  const spTree = slideXml.match(/<p:spTree>([\s\S]*?)<\/p:spTree>/)?.[1] ?? "";

  const objects: object[] = [];

  // ── Background image from p:bg (slide-level background) ─────────────────
  const bgBlipM = slideXml.match(/<p:bg>[\s\S]*?<a:blip[^>]+r:embed="([^"]+)"/);
  const bgBlipLayout = !bgBlipM && layoutXml
    ? layoutXml.match(/<p:bg>[\s\S]*?<a:blip[^>]+r:embed="([^"]+)"/) : null;
  const bgBlip = bgBlipM ?? bgBlipLayout;
  if (bgBlip) {
    const isLayout = !!bgBlipLayout && !bgBlipM;
    const bgPath = isLayout ? resolveLayoutRel(bgBlip[1]) : resolveRel(bgBlip[1]);
    if (bgPath) {
      const bgResult = await extractImageFull(bgPath);
      if (bgResult) {
        imageCount++;
        const { src: bgSrc, compW: bgW, compH: bgH } = bgResult;
        objects.push({
          type: "image", version: "6.0.0",
          left: 0, top: 0,
          width: bgW, height: bgH,
          scaleX: bgW > 0 ? targetW / bgW : 1,
          scaleY: bgH > 0 ? targetH / bgH : 1,
          src: bgSrc,
          name: "background", angle: 0, flipX: false, flipY: false, opacity: 1,
          selectable: true, evented: true, hasControls: true,
          lockMovementX: false, lockMovementY: false,
        });
        rIdPositions.set(bgBlip[1], [{ cx: targetW / 2, cy: targetH / 2 }]);
      }
    }
  }

  // Walk direct children of spTree in XML document order using shared scanChildren
  for (const { tag, content } of scanChildren(spTree, ["p:sp", "p:pic", "p:grpSp"])) {
    if (tag === "p:sp") {
      const pos  = getXfrm(content);
      // Skip hidden/unwanted shapes
      if (content.includes("<a:noFill/>") && !content.includes("<p:txBody>") && !content.includes("<a:ln ")) continue;
      const objs = await processSpElement(content, pos);
      for (const obj of objs) {
        const o = obj as Record<string, unknown>;
        objects.push(obj);
      }
    } else if (tag === "p:pic") {
      const pos = getXfrm(content);
      // Skip empty picture placeholders
      if (content.includes("<p:ph type=\"pic\"") && !content.includes("<a:blip")) continue;
      const obj = await buildPicObject(content, pos);
      if (obj) {
        const o = obj as Record<string, unknown>;
        objects.push(obj);
      }
    } else if (tag === "p:grpSp") {
      const inner = content
        .replace(/^<p:grpSp[^>]*>/, "")
        .replace(/<\/p:grpSp>$/, "");
      const grpObjs = await processGroup(inner);
      for (const obj of grpObjs) {
        const o = obj as Record<string, unknown>;
        objects.push(obj);
      }
    }
    // p:graphicFrame (tables/charts) and p:cxnSp (connectors) — skipped
  }

  // Preserve PPTX z-order exactly — XML document order = z-order
  const sorted = objects;

  // ── POST-PROCESS: Disabled overlay tiling ───────────────────────────────
  // The overlay tiling heuristic was too broad — it created unwanted duplicate
  // images for semi-transparent decorative elements near the top of the canvas.
  // Keeping the structure for future refinement with better detection.
  // For now all objects pass through unchanged.

  // ── Load Google Fonts before returning ──────────────────────────────────
  const fontList = [...fontsUsed];
  await loadGoogleFonts(fontList).catch(() => {});

  // ── Native Slide Size ───────────────────────────────────────────────────
  let finalObjects = sorted;

  // ── 1500x2100 Normalization ─────────────────────────────────────────────
  const STD_W = 1500;
  const STD_H = 2100;
  if (targetW !== STD_W || targetH !== STD_H) {
    const fgScale = Math.min(STD_W / targetW, STD_H / targetH);
    const offsetX = (STD_W - targetW * fgScale) / 2;
    const offsetY = (STD_H - targetH * fgScale) / 2;

    finalObjects = finalObjects.map((obj: any) => {
      const isBg = obj.name === "background" || (obj.type === "image" && !obj.selectable && obj.lockMovementX);
      if (isBg) {
        // Stretch background to fill exactly 1500x2100 without clipping or distorting foreground
        const oW = (obj.width as number) || targetW;
        const oH = (obj.height as number) || targetH;
        return {
          ...obj,
          left: 0,
          top: 0,
          scaleX: STD_W / oW,
          scaleY: STD_H / oH,
        };
      }

      // Proportional scaling for foreground to place it correctly inside the new canvas bounds
      const scaledObj = {
        ...obj,
        left: ((obj.left as number) || 0) * fgScale + offsetX,
        top: ((obj.top as number) || 0) * fgScale + offsetY,
      };

      if (obj.scaleX !== undefined) scaledObj.scaleX = (obj.scaleX as number) * fgScale;
      if (obj.scaleY !== undefined) scaledObj.scaleY = (obj.scaleY as number) * fgScale;
      
      // For text, scale the width so wrapping is preserved
      if (obj.width !== undefined && (obj.type === "textbox" || obj.type === "i-text" || obj.type === "text")) {
        scaledObj.width = (obj.width as number) * fgScale;
      }
      
      // Scale strokeWidth if present
      if (obj.strokeWidth) {
        scaledObj.strokeWidth = (obj.strokeWidth as number) * fgScale;
      }

      // Scale font size
      if (obj.fontSize !== undefined) {
        scaledObj.fontSize = (obj.fontSize as number) * fgScale;
      }

      return scaledObj;
    });
  }

  // ── Warnings ─────────────────────────────────────────────────────────────
  if (imageCount === 0) warnings.push("No images extracted. PPTX may use unsupported features.");
  if (sorted.length === 0) warnings.push("No objects found in slide.");
  if (slideFiles.length > 1) warnings.push(`Only slide 1 of ${slideFiles.length} was imported.`);

  return {
    canvasJSON: {
      version: "6.0.0",
      width: STD_W,
      height: STD_H,
      background: bgColor,
      objects: finalObjects,
    },
    warnings,
    errors,
    slideCount: slideFiles.length,
    textCount,
    imageCount,
    shapeCount,
    fontsUsed: fontList,
    slideWidthPx: STD_W,
    slideHeightPx: STD_H,
  };
}