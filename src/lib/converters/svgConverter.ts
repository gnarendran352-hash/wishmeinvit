/* ========================================
   SVG → FABRIC.JS CONVERTER
   Converts SVG elements to Fabric.js objects.
   ALL text becomes editable textboxes.
   Background becomes changeable canvas color.
   ======================================== */

import { BASE_W, BASE_H } from "../canvas/scaler";
import { ConversionResult } from "./index";

export async function convertSvgToFabric(svgString: string): Promise<ConversionResult> {
  const warnings: string[] = [];
  const objects: unknown[] = [];
  let bgColor = "#FFFFFF";
  let textCount = 0;
  let imageCount = 0;

  const parser = new DOMParser();
  const doc    = parser.parseFromString(svgString, "image/svg+xml");
  const svgEl  = doc.documentElement;

  // Check for parse errors
  if (svgEl.tagName === "parsererror") {
    throw new Error("Invalid SVG: " + svgEl.textContent);
  }

  // ── 1. Get SVG viewBox / dimensions ──────────────────────────
  const vb    = svgEl.getAttribute("viewBox")?.split(/\s+|,/).map(Number) ?? [];
  const svgW  = vb[2] || parseFloat(svgEl.getAttribute("width")  ?? "1500") || 1500;
  const svgH  = vb[3] || parseFloat(svgEl.getAttribute("height") ?? "2100") || 2100;
  const scaleX = BASE_W / svgW;
  const scaleY = BASE_H / svgH;

  // ── 2. Background ─────────────────────────────────────────────
  // Check SVG background: first rect child, or style attribute
  const style = svgEl.getAttribute("style") ?? "";
  const bgMatch = style.match(/background(?:-color)?:\s*([^;]+)/);
  if (bgMatch) bgColor = bgMatch[1].trim();

  // Check first rect that likely covers the whole SVG
  const firstRect = doc.querySelector("rect");
  if (firstRect) {
    const fill = firstRect.getAttribute("fill") ?? firstRect.style?.fill ?? "";
    const w = parseFloat(firstRect.getAttribute("width") ?? "0");
    const h = parseFloat(firstRect.getAttribute("height") ?? "0");
    const isFullBg = w >= svgW * 0.9 && h >= svgH * 0.9;
    if (isFullBg && fill && fill !== "none") {
      bgColor = fill;
      // Don't add it to objects — it becomes canvas background
      firstRect.remove();
    }
  }

  // ── 3. Walk all SVG elements ──────────────────────────────────
  function walk(parent: Element): void {
    for (const child of Array.from(parent.children)) {
      const tag = child.tagName.toLowerCase();

      if (tag === "defs" || tag === "style" || tag === "metadata") continue;

      if (tag === "text" || tag === "tspan") {
        const text = child.textContent?.trim() ?? "";
        if (!text) continue;

        const x      = parseFloat(child.getAttribute("x") ?? "0") * scaleX;
        const y      = parseFloat(child.getAttribute("y") ?? "0") * scaleY;
        const size   = parseFloat(child.getAttribute("font-size") ??
                       child.getAttribute("fontSize") ?? "28");
        const family = child.getAttribute("font-family") ?? "Cormorant Garamond";
        const weight = child.getAttribute("font-weight") ?? "normal";
        const fill   = child.getAttribute("fill") ?? "#2C2C2C";
        const anchor = child.getAttribute("text-anchor") ?? "start";
        const align  = anchor === "middle" ? "center" : anchor === "end" ? "right" : "left";

        const fontSizePx = size * Math.min(scaleX, scaleY);

        objects.push({
          type: "textbox", version: "6.0.0",
          name: guessFieldName(text),
          text, fill,
          left:       Math.max(0, x),
          top:        Math.max(0, y - fontSizePx), // SVG y is baseline, Fabric is top-left
          width:      BASE_W - x > 100 ? BASE_W - x : BASE_W * 0.8,
          fontSize:   Math.round(fontSizePx),
          fontFamily: family,
          fontWeight: weight,
          textAlign:  align,
          lineHeight: 1.3,
          editable: true, selectable: true, evented: true,
        });
        textCount++;
        continue;
      }

      if (tag === "image") {
        const href = child.getAttribute("href") ?? child.getAttribute("xlink:href") ?? "";
        const x    = parseFloat(child.getAttribute("x") ?? "0") * scaleX;
        const y    = parseFloat(child.getAttribute("y") ?? "0") * scaleY;
        const w    = parseFloat(child.getAttribute("width")  ?? "100") * scaleX;
        const h    = parseFloat(child.getAttribute("height") ?? "100") * scaleY;
        if (!href) continue;
        objects.push({
          type: "image", version: "6.0.0",
          name: "imported-image", src: href,
          left: x, top: y, width: w, height: h,
          selectable: true, evented: true,
        });
        imageCount++;
        continue;
      }

      if (tag === "rect") {
        const x  = parseFloat(child.getAttribute("x")      ?? "0") * scaleX;
        const y  = parseFloat(child.getAttribute("y")      ?? "0") * scaleY;
        const w  = parseFloat(child.getAttribute("width")  ?? "100") * scaleX;
        const h  = parseFloat(child.getAttribute("height") ?? "100") * scaleY;
        const fill = child.getAttribute("fill") ?? "transparent";
        const stroke = child.getAttribute("stroke") ?? "";
        const sw     = parseFloat(child.getAttribute("stroke-width") ?? "1");
        const rx     = parseFloat(child.getAttribute("rx") ?? "0") * scaleX;
        if (fill === "none" && !stroke) continue;
        objects.push({
          type: "rect", version: "6.0.0",
          left: x, top: y, width: w, height: h,
          fill: fill === "none" ? "transparent" : fill,
          stroke: stroke || null, strokeWidth: sw * Math.min(scaleX, scaleY),
          rx, selectable: true, evented: true,
        });
        continue;
      }

      if (tag === "circle" || tag === "ellipse") {
        const cx  = parseFloat(child.getAttribute("cx") ?? "0") * scaleX;
        const cy  = parseFloat(child.getAttribute("cy") ?? "0") * scaleY;
        const rx_ = parseFloat(child.getAttribute("rx") ?? child.getAttribute("r") ?? "50") * scaleX;
        const ry_ = parseFloat(child.getAttribute("ry") ?? child.getAttribute("r") ?? "50") * scaleY;
        const fill = child.getAttribute("fill") ?? "transparent";
        objects.push({
          type: "ellipse", version: "6.0.0",
          left: cx - rx_, top: cy - ry_, rx: rx_, ry: ry_,
          fill: fill === "none" ? "transparent" : fill,
          selectable: true, evented: true,
        });
        continue;
      }

      if (tag === "path") {
        const d    = child.getAttribute("d") ?? "";
        const fill = child.getAttribute("fill") ?? "transparent";
        const stroke = child.getAttribute("stroke") ?? "";
        if (!d) continue;
        objects.push({
          type: "path", version: "6.0.0",
          path: d, fill: fill === "none" ? "transparent" : fill,
          stroke: stroke || null,
          scaleX: scaleX, scaleY: scaleY,
          selectable: true, evented: true,
        });
        continue;
      }

      // Recurse into groups, etc.
      if (["g","svg","symbol"].includes(tag)) walk(child);
    }
  }

  walk(svgEl);

  if (objects.length === 0) warnings.push("No renderable elements found in SVG.");

  return {
    fabricJSON: JSON.stringify({ version: "6.0.0", width: BASE_W, height: BASE_H, background: bgColor, objects }),
    warnings,
    slideCount: 1,
    textCount,
    imageCount,
    bgColor,
  };
}

function guessFieldName(text: string): string {
  const lower = text.toLowerCase();
  if (/bride|dulhan|pennu/.test(lower))    return "bride_name";
  if (/groom|dulha|mavan/.test(lower))     return "groom_name";
  if (/venue|hall|palace/.test(lower))     return "venue_name";
  if (/address|city|street/.test(lower))   return "venue_address";
  if (/date|\d{1,2}[\/\-]/.test(lower))   return "wedding_date";
  if (/pm|am|\d:\d\d/.test(lower))         return "day_time";
  if (/rsvp|confirm/.test(lower))          return "rsvp_note";
  if (/invitation|welcome/.test(lower))    return "heading";
  return "text";
}
