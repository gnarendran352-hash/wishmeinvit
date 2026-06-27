/* ========================================
   PPTX → FABRIC.JS CONVERTER
   Extracts text, images, background from
   PowerPoint files. Everything editable.
   ======================================== */

import JSZip from "jszip";
import { BASE_W, BASE_H } from "../canvas/scaler";

export interface ConversionResult {
  fabricJSON: string;    // Full Fabric.js canvas JSON string
  warnings:   string[];  // Non-fatal issues
  slideCount: number;
  textCount:  number;
  imageCount: number;
  bgColor:    string;
}

// EMU (English Metric Units) per pixel at 96dpi
// 1 inch = 914400 EMU = 96px → 1 EMU = 96/914400 px
const EMU_TO_PX = 96 / 914400;

// Standard PPTX slide: 9144000 × 5143500 EMU (widescreen 10" × 7.5" at 96dpi)
const SLIDE_W_EMU = 9144000;
const SLIDE_H_EMU = 5143500;

function emuToPx(emu: number): number {
  return emu * EMU_TO_PX;
}

function scaleX(px: number): number {
  const slidePxW = emuToPx(SLIDE_W_EMU); // 960px
  return (px / slidePxW) * BASE_W;
}

function scaleY(px: number): number {
  const slidePxH = emuToPx(SLIDE_H_EMU); // 540px
  return (px / slidePxH) * BASE_H;
}

function parseXml(xmlStr: string): Document {
  if (typeof DOMParser !== "undefined") {
    return new DOMParser().parseFromString(xmlStr, "text/xml");
  }
  throw new Error("DOMParser not available");
}

function attr(el: Element, name: string): string {
  return el.getAttribute(name) ?? "";
}

function getAttrNS(el: Element, ns: string, name: string): string {
  return el.getAttributeNS(ns, name) ?? el.getAttribute(`${ns}:${name}`) ?? "";
}

/** Extract solid fill color from a:solidFill or p:solidFill */
function extractSolidFill(el: Element): string | null {
  const srgb = el.querySelector("srgbClr");
  if (srgb) return `#${attr(srgb, "val")}`;
  const prstClr = el.querySelector("prstClr");
  if (prstClr) {
    const map: Record<string, string> = {
      white: "#FFFFFF", black: "#000000", red: "#FF0000",
      blue: "#0000FF", green: "#008000", yellow: "#FFFF00",
    };
    return map[attr(prstClr, "val")] ?? null;
  }
  return null;
}

/** Parse text run properties */
function parseRunProps(rPr: Element | null): {
  fontSize: number; fontFamily: string; bold: boolean;
  italic: boolean; color: string; underline: boolean;
} {
  const defaults = { fontSize: 28, fontFamily: "Cormorant Garamond", bold: false, italic: false, color: "#2C2C2C", underline: false };
  if (!rPr) return defaults;

  const szVal = attr(rPr, "sz");
  const fontSize = szVal ? (parseInt(szVal, 10) / 100) * (BASE_W / 10.8) / 96 * 72 : 28;
  // sz is in hundredths of a point. Convert to px at 96dpi: sz/100 * 96/72
  const fontSizePx = szVal ? (parseInt(szVal, 10) / 100) * (96 / 72) * (BASE_W / 960) : 28;

  const latin = rPr.querySelector("latin");
  const fontFamily = latin ? (attr(latin, "typeface") || "Cormorant Garamond") : "Cormorant Garamond";
  const bold      = attr(rPr, "b") === "1";
  const italic    = attr(rPr, "i") === "1";
  const underline = attr(rPr, "u") !== "none" && attr(rPr, "u") !== "";

  const solidFill = rPr.querySelector("solidFill");
  const color = solidFill ? (extractSolidFill(solidFill) ?? "#2C2C2C") : "#2C2C2C";

  return { fontSize: Math.round(fontSizePx), fontFamily, bold, italic, color, underline };
}

export async function convertPptxToFabric(file: File): Promise<ConversionResult> {
  const warnings: string[] = [];
  const objects: unknown[] = [];
  let bgColor = "#FFFFFF";
  let textCount = 0;
  let imageCount = 0;

  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  // ── 1. Load slide 1 ──────────────────────────────────────────
  const slideFile = zip.file("ppt/slides/slide1.xml");
  if (!slideFile) {
    throw new Error("No slides found in PPTX file");
  }
  const slideXml = await slideFile.async("text");
  const slideDoc = parseXml(slideXml);

  // ── 2. Background color ──────────────────────────────────────
  const bgEl = slideDoc.querySelector("bg bgPr solidFill") ||
               slideDoc.querySelector("bgPr solidFill");
  if (bgEl) {
    const color = extractSolidFill(bgEl);
    if (color) bgColor = color;
  }

  // Try slide layout for background
  if (bgColor === "#FFFFFF") {
    try {
      const layoutFile = zip.file("ppt/slideLayouts/slideLayout1.xml");
      if (layoutFile) {
        const layoutXml = await layoutFile.async("text");
        const layoutDoc = parseXml(layoutXml);
        const layoutBg = layoutDoc.querySelector("bg bgPr solidFill") ||
                         layoutDoc.querySelector("bgPr solidFill");
        if (layoutBg) {
          const c = extractSolidFill(layoutBg);
          if (c) bgColor = c;
        }
      }
    } catch { /* ignore */ }
  }

  // ── 3. Media files (images) ──────────────────────────────────
  const mediaMap: Map<string, string> = new Map();
  for (const [path, fileObj] of Object.entries(zip.files)) {
    if (path.startsWith("ppt/media/") && !fileObj.dir) {
      try {
        const ext = path.split(".").pop()?.toLowerCase() ?? "jpg";
        const mimeType = ext === "png" ? "image/png" : ext === "svg" ? "image/svg+xml" : "image/jpeg";
        const data = await fileObj.async("base64");
        mediaMap.set(path, `data:${mimeType};base64,${data}`);
      } catch { /* ignore */ }
    }
  }

  // ── 4. Slide relationships (map rId → media path) ────────────
  const relsFile = zip.file("ppt/slides/_rels/slide1.xml.rels");
  const relMap: Map<string, string> = new Map();
  if (relsFile) {
    const relsXml = await relsFile.async("text");
    const relsDoc = parseXml(relsXml);
    relsDoc.querySelectorAll("Relationship").forEach(rel => {
      const id = attr(rel, "Id");
      const target = attr(rel, "Target");
      if (target.startsWith("../media/")) {
        const mediaPath = "ppt/media/" + target.replace("../media/", "");
        relMap.set(id, mediaPath);
      }
    });
  }

  // ── 5. Parse shapes (text frames + images) ───────────────────
  const spTree = slideDoc.querySelector("spTree");
  if (spTree) {
    // Text shapes
    spTree.querySelectorAll("sp").forEach((sp, spIdx) => {
      const xfrm = sp.querySelector("xfrm");
      const off  = xfrm?.querySelector("off");
      const ext  = xfrm?.querySelector("ext");

      const xEmu = parseInt(attr(off ?? new Element(), "x") || "0", 10);
      const yEmu = parseInt(attr(off ?? new Element(), "y") || "0", 10);
      const wEmu = parseInt(attr(ext ?? new Element(), "cx") || "1000000", 10);
      const hEmu = parseInt(attr(ext ?? new Element(), "cy") || "500000", 10);

      const left  = scaleX(emuToPx(xEmu));
      const top   = scaleY(emuToPx(yEmu));
      const width = scaleX(emuToPx(wEmu));

      // Collect all text from all paragraphs
      const paragraphs = sp.querySelectorAll("p");
      const textLines: string[] = [];
      let firstRunProps: ReturnType<typeof parseRunProps> | null = null;
      let pAlign = "center";

      paragraphs.forEach(p => {
        const pPr = p.querySelector("pPr");
        if (pPr) {
          const algn = attr(pPr, "algn");
          if (algn === "l" || algn === "left") pAlign = "left";
          else if (algn === "r" || algn === "right") pAlign = "right";
          else pAlign = "center";
        }

        const runs = p.querySelectorAll("r");
        if (runs.length === 0) { textLines.push(""); return; }

        let lineText = "";
        runs.forEach(r => {
          const rPr = r.querySelector("rPr");
          if (!firstRunProps) firstRunProps = parseRunProps(rPr);
          const t = r.querySelector("t");
          lineText += t?.textContent ?? "";
        });
        if (lineText) textLines.push(lineText);
      });

      const fullText = textLines.join("\n").trim();
      if (!fullText) return; // Skip empty text frames

      const props = firstRunProps ?? parseRunProps(null);
      const fieldName = guessFieldName(fullText, spIdx);

      objects.push({
        type:        "textbox",
        version:     "6.0.0",
        name:        fieldName,
        text:        fullText,
        left:        Math.max(0, left),
        top:         Math.max(0, top),
        width:       Math.min(BASE_W - left, Math.max(200, width)),
        fontSize:    props.fontSize,
        fontFamily:  props.fontFamily,
        fill:        props.color,
        fontWeight:  props.bold    ? "bold"   : "normal",
        fontStyle:   props.italic  ? "italic" : "normal",
        underline:   props.underline,
        textAlign:   pAlign,
        lineHeight:  1.3,
        editable:    true,
        selectable:  true,
        evented:     true,
      });
      textCount++;
    });

    // Image shapes
    spTree.querySelectorAll("pic").forEach(pic => {
      const xfrm = pic.querySelector("xfrm");
      const off  = xfrm?.querySelector("off");
      const ext  = xfrm?.querySelector("ext");

      const xEmu = parseInt(attr(off ?? new Element(), "x") || "0", 10);
      const yEmu = parseInt(attr(off ?? new Element(), "y") || "0", 10);
      const wEmu = parseInt(attr(ext ?? new Element(), "cx") || "2000000", 10);
      const hEmu = parseInt(attr(ext ?? new Element(), "cy") || "2000000", 10);

      // Get rId from blipFill
      const blip = pic.querySelector("blip");
      const rId  = blip?.getAttribute("r:embed") ?? blip?.getAttribute("embed") ?? "";
      const mediaPath = relMap.get(rId);
      const src = mediaPath ? (mediaMap.get(mediaPath) ?? null) : null;
      if (!src) return;

      objects.push({
        type:        "image",
        version:     "6.0.0",
        name:        "imported-image",
        src,
        left:        scaleX(emuToPx(xEmu)),
        top:         scaleY(emuToPx(yEmu)),
        width:       emuToPx(wEmu),
        height:      emuToPx(hEmu),
        scaleX:      scaleX(emuToPx(wEmu)) / Math.max(1, emuToPx(wEmu)),
        scaleY:      scaleY(emuToPx(hEmu)) / Math.max(1, emuToPx(hEmu)),
        selectable:  true,
        evented:     true,
      });
      imageCount++;
    });
  }

  if (objects.length === 0) {
    warnings.push("No content extracted from PPTX. The slide may use unsupported features.");
  }

  const fabricJSON = JSON.stringify({
    version:    "6.0.0",
    width:      BASE_W,
    height:     BASE_H,
    background: bgColor,
    objects,
  });

  return { fabricJSON, warnings, slideCount: 1, textCount, imageCount, bgColor };
}

/** Guess the semantic field name from text content */
function guessFieldName(text: string, idx: number): string {
  const lower = text.toLowerCase();
  if (/bride|dulhan|pennu/.test(lower))              return "bride_name";
  if (/groom|dulha|mavan/.test(lower))               return "groom_name";
  if (/venue|hall|garden|palace|hotel/.test(lower))  return "venue_name";
  if (/address|st\.|street|city|nagar/.test(lower))  return "venue_address";
  if (/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(lower)) return "wedding_date";
  if (/january|february|march|april|may|june|july|august|september|october|november|december/.test(lower)) return "wedding_date";
  if (/pm|am|o'clock|\d:\d\d/.test(lower))           return "day_time";
  if (/rsvp|confirm|reply/.test(lower))              return "rsvp_note";
  if (/invitation|invite|welcome/.test(lower))       return "heading";
  if (/family|parents|son|daughter|together/.test(lower)) return "parent_names";
  return `text_${idx}`;
}
