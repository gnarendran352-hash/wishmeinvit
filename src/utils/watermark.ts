/* ============================================================
   WISH ME INVITES — WATERMARK SYSTEM v5
   ─────────────────────────────────────────────────────────────

   ADAPTIVE CONTRAST watermark — automatically chooses
   white (#FFFFFF) or black (#000000) based on the background
   brightness of the canvas, just like Canva / Shutterstock.

   TWO separate mechanisms:

   1. buildWatermarkCSSBackground(opts?)
      → CSS SVG background for the live EDITOR PREVIEW overlay.
      → Applied as a div overlay, pointer-events:none.

   2. applyFabricWatermark(canvas, fabricMod, opts?)
      → Adds real Fabric.js Text objects to the canvas grid.
      → Call removeFabricWatermark() right after toDataURL().

   ============================================================ */

export const WATERMARK_TEXT = "WISH ME INVITES";
export const WATERMARK_TAG  = "__wmi_watermark__";

/* ─────────────────────────────────────────────────────────────
   BRIGHTNESS ANALYSIS
   Samples the Fabric.js canvas pixels to determine the
   average brightness of the design. Returns 0 (black) – 255 (white).
   ─────────────────────────────────────────────────────────── */
export function analyzeCanvasBrightness(canvas: any): number {
  try {
    const el: HTMLCanvasElement = canvas.getElement?.() ?? canvas.lowerCanvasEl;
    if (!el) return 200; // assume light
    const ctx = el.getContext("2d");
    if (!ctx) return 200;
    const W = el.width  || 100;
    const H = el.height || 100;
    // Sample a 20×20 grid for speed
    const SAMPLES = 20;
    const stepX = Math.floor(W / SAMPLES);
    const stepY = Math.floor(H / SAMPLES);
    let total = 0, count = 0;
    for (let y = 0; y < H; y += stepY) {
      for (let x = 0; x < W; x += stepX) {
        try {
          const px = ctx.getImageData(x, y, 1, 1).data;
          // Perceived luminance formula
          total += 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2];
          count++;
        } catch { /* CORS — skip pixel */ }
      }
    }
    return count > 0 ? total / count : 200;
  } catch {
    return 200; // assume light on any error
  }
}

/* ─────────────────────────────────────────────────────────────
   SMART COLOR PICKER
   Returns { color, opacity } based on background brightness.
   ─────────────────────────────────────────────────────────── */
export function getAdaptiveWatermarkColor(brightness: number): { color: string; opacity: number } {
  if (brightness < 80) {
    // Very dark background → white watermark, higher opacity
    return { color: "#FFFFFF", opacity: 0.18 };
  } else if (brightness < 150) {
    // Medium brightness → contrast check
    return brightness < 120
      ? { color: "#FFFFFF", opacity: 0.15 }
      : { color: "#000000", opacity: 0.13 };
  } else {
    // Light background → dark watermark
    return { color: "#000000", opacity: 0.12 };
  }
}

/* ─────────────────────────────────────────────────────────────
   CSS SVG WATERMARK BACKGROUND — for live editor overlay div.
   Generates an SVG tile with exactly ONE "WISH ME INVITES" text
   centered in the tile. Browser repeats the tile as a pattern.
   This guarantees EVEN spacing with NO overlaps.

   Usage in JSX:
     <div style={{ backgroundImage: buildWatermarkCSSBackground() }} />
   ─────────────────────────────────────────────────────────── */
export function buildWatermarkCSSBackground(opts?: {
  stepX?:    number;   // horizontal tile width  (default 350)
  stepY?:    number;   // vertical tile height   (default 280)
  opacity?:  number;   // fill opacity           (default 0.13)
  angle?:    number;   // rotation in degrees    (default -45)
  fontSize?: number;   // font size px           (default 22)
  color?:    string;   // fill color             (default #323232)
}): string {
  const stepX    = opts?.stepX    ?? 350;
  const stepY    = opts?.stepY    ?? 280;
  const opacity  = opts?.opacity  ?? 0.13;
  const angle    = opts?.angle    ?? -45;
  const fontSize = opts?.fontSize ?? 22;
  const color    = opts?.color    ?? "#323232";
  const cx       = stepX / 2;
  const cy       = stepY / 2;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${stepX}" height="${stepY}">`,
    `<text`,
    ` x="${cx}" y="${cy}"`,
    ` font-family="Montserrat,Arial,Helvetica,sans-serif"`,
    ` font-size="${fontSize}"`,
    ` font-weight="700"`,
    ` fill="${color}"`,
    ` fill-opacity="${opacity}"`,
    ` text-anchor="middle"`,
    ` dominant-baseline="middle"`,
    ` transform="rotate(${angle} ${cx} ${cy})"`,
    ` letter-spacing="4"`,
    `>${WATERMARK_TEXT}</text>`,
    `</svg>`,
  ].join("");

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* ─────────────────────────────────────────────────────────────
   FABRIC.JS WATERMARK — applied just before canvas export.

   Grid layout: places ONE text object per tile (stepX × stepY).
   Diagonal offset: odd rows are shifted +stepX/2 for a staggered
   diamond pattern (more coverage, still no overlaps).

   Call applyFabricWatermark(canvas, fabric)  → returns added[]
   Call removeFabricWatermark(canvas, added)   → cleans up
   ─────────────────────────────────────────────────────────── */
export function applyFabricWatermark(
  canvas:    any,   // fabric.Canvas instance
  fabricMod: any,   // the `fabric` module import
  opts?: {
    text?:     string;
    opacity?:  number;   // override auto-detected opacity
    angle?:    number;
    fontSize?: number;
    color?:    string;   // override auto-detected color
    stepX?:    number;
    stepY?:    number;
  },
): any[] {
  const W = (canvas.width  as number) || 1500;
  const H = (canvas.height as number) || 2100;

  // ── Auto-detect adaptive color from canvas brightness ──
  const brightness = analyzeCanvasBrightness(canvas);
  const adaptive   = getAdaptiveWatermarkColor(brightness);

  const text     = opts?.text     ?? WATERMARK_TEXT;
  const angle    = opts?.angle    ?? -45;
  const fontSize = opts?.fontSize ?? Math.max(48, Math.round(W / 22));
  const color    = opts?.color    ?? adaptive.color;
  const opacity  = opts?.opacity  ?? adaptive.opacity;
  const stepX    = opts?.stepX    ?? 350;
  const stepY    = opts?.stepY    ?? 280;

  // Use FabricText (v6) or Text (v5 compat)
  const TextClass = fabricMod.FabricText ?? fabricMod.Text;

  const added: any[] = [];

  // ── Staggered grid: rows are offset by stepX/2 alternately ──
  // This gives diamond-pattern coverage with zero overlaps.
  let row = -2;
  while (row * stepY < H + stepY * 2) {
    const xOffset = (row % 2 === 0) ? 0 : stepX / 2;
    let col = -2;
    while (col * stepX + xOffset < W + stepX * 2) {
      const t = new TextClass(text, {
        left:        col * stepX + xOffset + stepX / 2,
        top:         row * stepY + stepY / 2,
        originX:     "center",
        originY:     "center",
        fontSize,
        fill:        color,
        opacity,
        angle,
        fontFamily:  "Montserrat",
        fontWeight:  "bold",
        charSpacing: 120,          // wide letter-spacing
        selectable:  false,
        evented:     false,
        hoverCursor: "default",
        name:        WATERMARK_TAG,
        excludeFromExport: false,
      });
      canvas.add(t);
      added.push(t);
      col++;
    }
    row++;
  }

  canvas.renderAll();
  return added;
}

/* ─────────────────────────────────────────────────────────────
   REMOVE WATERMARK
   ─────────────────────────────────────────────────────────── */
export function removeFabricWatermark(canvas: any, objects: any[]): void {
  objects.forEach(obj => canvas.remove(obj));
  canvas.renderAll();
}

/* ─────────────────────────────────────────────────────────────
   CANVAS 2D WATERMARK — for fallback (no Fabric.js)
   Used in PublicCardPage when Fabric canvas is unavailable.
   ─────────────────────────────────────────────────────────── */
export function applyCanvas2DWatermark(ctx: CanvasRenderingContext2D, W: number, H: number, opts?: {
  color?:    string;
  opacity?:  number;
  fontSize?: number;
  stepX?:    number;
  stepY?:    number;
}): void {
  const fontSize = opts?.fontSize ?? Math.max(36, Math.round(W / 28));
  const stepX    = opts?.stepX    ?? 350;
  const stepY    = opts?.stepY    ?? 280;
  const color    = opts?.color    ?? "#000000";
  const opacity  = opts?.opacity  ?? 0.12;

  ctx.save();
  ctx.font        = `bold ${fontSize}px Montserrat, Arial, sans-serif`;
  ctx.fillStyle   = color;
  ctx.globalAlpha = opacity;
  ctx.textAlign   = "center";
  ctx.textBaseline = "middle";

  let row = -2;
  while (row * stepY < H + stepY * 2) {
    const xOffset = (row % 2 === 0) ? 0 : stepX / 2;
    let col = -2;
    while (col * stepX + xOffset < W + stepX * 2) {
      ctx.save();
      ctx.translate(col * stepX + xOffset + stepX / 2, row * stepY + stepY / 2);
      ctx.rotate(-Math.PI / 4);
      ctx.fillText(WATERMARK_TEXT, 0, 0);
      ctx.restore();
      col++;
    }
    row++;
  }
  ctx.restore();
}

/* ── Legacy aliases for backward compatibility ── */
export const applyWatermark  = applyFabricWatermark;
export const removeWatermark = removeFabricWatermark;
