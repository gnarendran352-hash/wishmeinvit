/* ========================================
   IMAGE → FABRIC.JS CONVERTER
   PNG/JPG/WEBP → Fabric.js canvas JSON
   Mode A: Full design image (locked background + text zones on top)
   Mode B: Transparent frame (editable BG color + text zones + frame on top)
   ======================================== */

import { BASE_W, BASE_H } from "../canvas/scaler";
import { ConversionResult } from "./index";

const BLUSH = "#FDF6EC";

function makeTextZone(
  name: string, text: string, topPct: number,
  opts: { fs?: number; ff?: string; fill?: string; fw?: string; fi?: string; cs?: number } = {}
) {
  return {
    type: "textbox", version: "6.0.0", name,
    left: 60, top: Math.round(BASE_H * topPct), width: BASE_W - 120,
    text,
    fontSize:    opts.fs   ?? 48,
    fontFamily:  opts.ff   ?? "Cormorant Garamond",
    fill:        opts.fill ?? "#2C2C2C",
    fontWeight:  opts.fw   ?? "normal",
    fontStyle:   opts.fi   ?? "normal",
    charSpacing: opts.cs   ?? 0,
    textAlign: "center", lineHeight: 1.3,
    editable: true, selectable: true, evented: true,
  };
}

const TEXT_ZONES = [
  makeTextZone("heading",            "✦  WEDDING INVITATION  ✦",   0.04, { fs: 34, ff: "Cinzel",         fill: "#D4AF37", fw: "bold", cs: 80 }),
  makeTextZone("parent_names",       "Together With Their Families", 0.26, { fs: 28,                       fill: "#5C3A1E", fi: "italic" }),
  makeTextZone("invitation_message", "cordially invite you to celebrate", 0.31, { fs: 24, fill: "#7A5C3C", fi: "italic" }),
  makeTextZone("bride_name",         "Bride Name",                  0.37, { fs: 96, ff: "Great Vibes",    fill: "#722F37" }),
  makeTextZone("ampersand",          "&",                           0.50, { fs: 72, ff: "Cinzel",         fill: "#D4AF37", fw: "bold" }),
  makeTextZone("groom_name",         "Groom Name",                  0.57, { fs: 96, ff: "Great Vibes",    fill: "#722F37" }),
  makeTextZone("wedding_date",       "Day, Month DD, YYYY",          0.68, { fs: 52, ff: "Cinzel",         fill: "#722F37", fw: "bold", cs: 30 }),
  makeTextZone("day_time",           "Monday  ·  7:00 PM Onwards",  0.74, { fs: 30, ff: "Cinzel",         fill: "#5C3A1E", cs: 40 }),
  makeTextZone("venue_name",         "Venue Name",                  0.80, { fs: 46,                       fill: "#722F37", fw: "bold" }),
  makeTextZone("venue_address",      "Venue Address, City",          0.86, { fs: 28,                       fill: "#7A5C3C", fi: "italic" }),
  makeTextZone("rsvp_note",          "Kindly RSVP by Date",          0.91, { fs: 24,                       fill: "#5C3A1E", fi: "italic" }),
];

/** Check if a PNG image has any transparent pixels */
async function hasTransparency(file: File): Promise<boolean> {
  // Only PNGs can have transparency
  if (!file.type.includes("png")) return false;
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(img.width, 100);
      canvas.height = Math.min(img.height, 100);
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); resolve(false); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      URL.revokeObjectURL(url);
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 200) { resolve(true); return; }
      }
      resolve(false);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
    img.src = url;
  });
}

/** Get image natural dimensions */
async function getImageDimensions(file: File): Promise<{ w: number; h: number }> {
  return new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); resolve({ w: img.naturalWidth, h: img.naturalHeight }); };
    img.onerror = () => { URL.revokeObjectURL(url); resolve({ w: BASE_W, h: BASE_H }); };
    img.src = url;
  });
}

export async function convertImageToFabric(file: File): Promise<ConversionResult> {
  const warnings: string[] = [];
  const isTransparent = await hasTransparency(file);
  const { w: iw, h: ih } = await getImageDimensions(file);

  // Convert file to base64 (will be uploaded to Storage by caller)
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const imgObj = {
    type: "image", version: "6.0.0",
    originX: "left", originY: "top",
    left: 0, top: 0, width: iw, height: ih,
    scaleX: BASE_W / iw, scaleY: BASE_H / ih,
    opacity: 1, visible: true,
    src: base64, crossOrigin: "anonymous",
    selectable: false, evented: false,
    hasControls: false, hasBorders: false,
    lockMovementX: true, lockMovementY: true,
    name: isTransparent ? "decorative-frame" : "background",
  };

  if (isTransparent) {
    warnings.push("Transparent PNG detected — placed as decorative frame overlay. Background color is changeable.");
  }

  const objects = isTransparent
    ? [...TEXT_ZONES, imgObj]  // Frame on top
    : [imgObj, ...TEXT_ZONES]; // Background underneath

  return {
    fabricJSON: JSON.stringify({
      version: "6.0.0", width: BASE_W, height: BASE_H,
      background: isTransparent ? BLUSH : "#FFFFFF",
      objects,
    }),
    warnings,
    slideCount: 1,
    textCount: TEXT_ZONES.length,
    imageCount: 1,
    bgColor: isTransparent ? BLUSH : "#FFFFFF",
  };
}
