/* ============================================================
   WISH ME INVITES — WATERMARK SYSTEM v6
   ─────────────────────────────────────────────────────────────

   Professional Canva-style diagonal tiled watermark.

   TWO separate mechanisms:

   1. buildWatermarkCSSBackground(opts?)
      → CSS SVG background for the live EDITOR PREVIEW overlay div.
      → Applied as a pointer-events:none div above the canvas.
      → Never modifies the Fabric.js canvas state.

   2. applyFabricWatermark(canvas, fabricMod, opts?)
      → Temporarily adds Fabric.js Text objects to the canvas.
      → Called ONLY during export (download/share).
      → Must always be followed by removeFabricWatermark() after toDataURL().
      → NEVER called during template load or editor mount.

   3. applyCanvas2DWatermark(ctx, W, H, opts?)
      → Fallback for non-Fabric export paths (PublicCardPage).

   Spec:
   ─────
   • Text:          "WISH ME INVITES"
   • Font:          Georgia, "Times New Roman", "Playfair Display", serif (Italic)
   • Weight:        500–600 (semibold)
   • Rotation:      -38°
   • Spacing:       400px horizontal, 260px vertical  (sparse — ~4 across, ~6 down)
   • Font size:     24px base (scaled to canvas width)
   • Opacity:       12–15%
   • Color logic:   Auto-detect brightness:
       dark bg  (<80)  → white #FFFFFF  @ 15%
       mid  bg  (80–150) → white or black @ 13%
       light bg (>150) → dark #444444   @ 12%

   ============================================================ */

export const WATERMARK_TEXT = "WISH ME INVITES";
export const WATERMARK_TAG  = "__wmi_watermark__";

/* ─────────────────────────────────────────────────────────────
   BRIGHTNESS ANALYSIS
   Samples Fabric canvas pixels → 0 (black) – 255 (white).
   ─────────────────────────────────────────────────────────── */
export function analyzeCanvasBrightness(canvas: any): number {
  try {
    const el: HTMLCanvasElement = canvas.getElement?.() ?? canvas.lowerCanvasEl;
    if (!el) return 200;
    const ctx = el.getContext("2d");
    if (!ctx) return 200;
    const W = el.width  || 100;
    const H = el.height || 100;
    const SAMPLES = 20;
    const stepX = Math.max(1, Math.floor(W / SAMPLES));
    const stepY = Math.max(1, Math.floor(H / SAMPLES));
    let total = 0, count = 0;
    for (let y = 0; y < H; y += stepY) {
      for (let x = 0; x < W; x += stepX) {
        try {
          const px = ctx.getImageData(x, y, 1, 1).data;
          total += px[3] === 0 ? 255 : 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2];
          count++;
        } catch { /* CORS — skip */ }
      }
    }
    return count > 0 ? total / count : 200;
  } catch {
    return 200;
  }
}

/* ─────────────────────────────────────────────────────────────
   SMART COLOR PICKER
   Returns { color, opacity } based on background brightness.
   ─────────────────────────────────────────────────────────── */
export function getAdaptiveWatermarkColor(brightness: number): { color: string; opacity: number } {
  if (brightness < 80) {
    // Very dark → white watermark
    return { color: "#FFFFFF", opacity: 0.15 };
  } else if (brightness < 120) {
    // Medium-dark → white
    return { color: "#FFFFFF", opacity: 0.13 };
  } else if (brightness < 150) {
    // Medium → dark
    return { color: "#444444", opacity: 0.13 };
  } else {
    // Light / white → dark gray
    return { color: "#444444", opacity: 0.12 };
  }
}

/* ─────────────────────────────────────────────────────────────
   CSS SVG WATERMARK BACKGROUND
   Used for the live editor PREVIEW overlay div only.
   Generates an SVG tile with exactly ONE centered text object.
   The browser tiles this SVG as a CSS background-image repeat.
   Ensures perfectly even spacing with zero overlaps.

   Usage in JSX:
     <div style={{
       backgroundImage: buildWatermarkCSSBackground(),
       backgroundRepeat: "repeat",
       backgroundSize: "280px 180px",
     }} />
   ─────────────────────────────────────────────────────────── */
export function buildWatermarkCSSBackground(opts?: {
  stepX?:    number;   // tile width  px (default 400)
  stepY?:    number;   // tile height px (default 260)
  opacity?:  number;   // fill opacity  (default 0.13)
  angle?:    number;   // rotation °    (default -38)
  fontSize?: number;   // font size px  (default 24)
  color?:    string;   // fill color    (default #444444)
}): string {
  const stepX    = opts?.stepX    ?? 400;
  const stepY    = opts?.stepY    ?? 260;
  const opacity  = opts?.opacity  ?? 0.13;
  const angle    = opts?.angle    ?? -38;
  const fontSize = opts?.fontSize ?? 24;
  const color    = opts?.color    ?? "#444444";
  const cx       = stepX / 2;
  const cy       = stepY / 2;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${stepX}" height="${stepY}">`,
    `<text`,
    ` x="${cx}" y="${cy}"`,
    ` font-family="Georgia,'Times New Roman','Playfair Display',serif"`,
    ` font-size="${fontSize}"`,
    ` font-style="italic"`,
    ` font-weight="600"`,
    ` fill="${color}"`,
    ` fill-opacity="${opacity}"`,
    ` text-anchor="middle"`,
    ` dominant-baseline="middle"`,
    ` transform="rotate(${angle} ${cx} ${cy})"`,
    ` letter-spacing="1"`,
    `>${WATERMARK_TEXT}</text>`,
    `</svg>`,
  ].join("");

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* ─────────────────────────────────────────────────────────────
   FABRIC.JS WATERMARK — export-only, temporary.

   Algorithm:
   - Start at -2 tiles before the canvas edges.
   - Place ONE text per grid cell (stepX × stepY).
   - Odd rows are offset by stepX/2 for a staggered brick pattern
     that gives full-coverage without any visual overlap.
   - Every text is rotated -38°, selectable:false, evented:false.
   - Tagged with WATERMARK_TAG so removeFabricWatermark() can
     find and remove them cleanly.

   IMPORTANT: ALWAYS call removeFabricWatermark() after toDataURL().
   ─────────────────────────────────────────────────────────── */
export function applyFabricWatermark(
  canvas:    any,
  fabricMod: any,
  opts?: {
    text?:     string;
    opacity?:  number;
    angle?:    number;
    fontSize?: number;
    color?:    string;
    stepX?:    number;
    stepY?:    number;
  },
): any[] {
  if (!canvas || !fabricMod) return [];

  const W = (canvas.width  as number) || 1080;
  const H = (canvas.height as number) || 1920;

  // Auto-detect color from canvas brightness
  const brightness = analyzeCanvasBrightness(canvas);
  const adaptive   = getAdaptiveWatermarkColor(brightness);

  const text     = opts?.text     ?? WATERMARK_TEXT;
  const angle    = opts?.angle    ?? -38;
  const stepX    = opts?.stepX    ?? 400;
  const stepY    = opts?.stepY    ?? 260;
  const color    = opts?.color    ?? adaptive.color;
  const opacity  = opts?.opacity  ?? adaptive.opacity;

  // Scale font proportionally to canvas width (so it looks good at all resolutions).
  // Base: 24px at 1080px wide canvas. Clamp to minimum 18px.
  const fontSize = opts?.fontSize ?? Math.round(Math.max(18, (W / 1080) * 28));

  const TextClass = fabricMod.FabricText ?? fabricMod.IText ?? fabricMod.Text;
  if (!TextClass) return [];

  const added: any[] = [];

  // Start 1 tile before the top-left so diagonal coverage reaches all corners.
  const startRow = -2;
  const startCol = -2;

  let row = startRow;
  while (row * stepY < H + stepY * 2) {
    // NO stagger — straight diagonal grid matches the reference image
    const xOffset = 0;
    let col = startCol;
    while (col * stepX + xOffset < W + stepX * 3) {
      const left = col * stepX + xOffset + stepX / 2;
      const top  = row * stepY + stepY / 2;

      const t = new TextClass(text, {
        left,
        top,
        originX:     "center",
        originY:     "center",
        fontSize,
        fill:        color,
        opacity,
        angle,
        fontFamily:  "Georgia",       // Fabric uses the first matching system font
        fontStyle:   "italic",
        fontWeight:  "600",
        charSpacing: 60,               // ~1px letter-spacing at typical font size
        selectable:  false,
        evented:     false,
        hoverCursor: "default",
        hasControls: false,
        hasBorders:  false,
        lockMovementX: true,
        lockMovementY: true,
        name:        WATERMARK_TAG,
        excludeFromExport: false,
      });

      canvas.add(t);
      added.push(t);
      col++;
    }
    row++;
  }

  // Bring all watermark objects to the very top (above design elements)
  added.forEach(t => canvas.bringObjectToFront(t));
  canvas.renderAll();
  return added;
}

/* ─────────────────────────────────────────────────────────────
   REMOVE WATERMARK — always call after export toDataURL()
   ─────────────────────────────────────────────────────────── */
export function removeFabricWatermark(canvas: any, objects: any[]): void {
  if (!canvas || !objects?.length) return;
  objects.forEach(obj => canvas.remove(obj));
  canvas.renderAll();
}

/* ─────────────────────────────────────────────────────────────
   CANVAS 2D WATERMARK — fallback for non-Fabric paths.
   Used in PublicCardPage when Fabric canvas is unavailable.
   ─────────────────────────────────────────────────────────── */
export function applyCanvas2DWatermark(
  ctx:  CanvasRenderingContext2D,
  W:    number,
  H:    number,
  opts?: {
    color?:    string;
    opacity?:  number;
    fontSize?: number;
    stepX?:    number;
    stepY?:    number;
  },
): void {
  const stepX    = opts?.stepX    ?? 280;
  const stepY    = opts?.stepY    ?? 180;
  const fontSize = opts?.fontSize ?? Math.round(Math.max(14, (W / 1080) * 22));
  const color    = opts?.color    ?? "#444444";
  const opacity  = opts?.opacity  ?? 0.12;
  const angle    = -38 * (Math.PI / 180);

  ctx.save();
  ctx.font         = `italic 600 ${fontSize}px Georgia,"Times New Roman",serif`;
  ctx.fillStyle    = color;
  ctx.globalAlpha  = opacity;
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";

  const startRow = -3;
  const startCol = -3;

  let row = startRow;
  while (row * stepY < H + stepY * 3) {
    const xOffset = (Math.abs(row) % 2 === 0) ? 0 : stepX / 2;
    let col = startCol;
    while (col * stepX + xOffset < W + stepX * 3) {
      const cx = col * stepX + xOffset + stepX / 2;
      const cy = row * stepY + stepY / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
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

/* ─────────────────────────────────────────────────────────────
   applyBranding — kept for backward compatibility.
   NOW ONLY applies watermark during export (called from exportService).
   Do NOT call this during canvas load / template mount.
   ─────────────────────────────────────────────────────────── */
export function applyBranding(
  canvas: any,
  isPremium: boolean,
  fabricMod: any,
  showBrandingOverride?: boolean,
): any[] {
  if (!canvas || !fabricMod) return [];

  // Remove any stale watermark objects first (safety cleanup)
  if (canvas.getObjects) {
    const stale = canvas.getObjects().filter((o: any) =>
      o.name === WATERMARK_TAG || o.name === "__wmi_branding__"
    );
    stale.forEach((o: any) => canvas.remove(o));
  }

  const showBranding = showBrandingOverride !== undefined
    ? showBrandingOverride
    : !isPremium;

  if (!showBranding) {
    if (canvas.renderAll) canvas.renderAll();
    return [];
  }

  return applyFabricWatermark(canvas, fabricMod);
}
