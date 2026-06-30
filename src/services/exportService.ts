import { applyFabricWatermark, removeFabricWatermark } from "../utils/watermark";
import * as fabric from "fabric";

/* ─── Brand strip height (px at the canvas's native resolution) ─── */
const BRAND_STRIP_HEIGHT = 52;

/**
 * Draws "wishmeinvites.com" branding text directly onto the canvas
 * using a Fabric Rect + IText overlay (non-destructive: removed after export).
 */
function addBrandingStrip(canvas: fabric.Canvas, fabricMod: any): fabric.Object[] {
  const W = canvas.getWidth();
  const H = canvas.getHeight();

  const bg = new fabricMod.Rect({
    left:             W / 2,
    top:              H - BRAND_STRIP_HEIGHT / 2,
    originX:          "center",
    originY:          "center",
    width:            W,
    height:           BRAND_STRIP_HEIGHT,
    fill:             "#ffffff", // White background
    selectable:       false,
    evented:          false,
    hasControls:      false,
    hasBorders:       false,
    name:             "__wmi_brand_strip__",
    excludeFromExport: false,
  });

  const label = new fabricMod.Text("wishmeinvites.com", {
    left:             W / 2,
    top:              H - BRAND_STRIP_HEIGHT / 2,
    originX:          "center",
    originY:          "center",
    fontSize:         Math.round(BRAND_STRIP_HEIGHT * 0.42),
    fill:             "#ec4899", // Logo Color
    fontFamily:       "Georgia, serif",
    fontWeight:       "700",
    charSpacing:      80,
    selectable:       false,
    evented:          false,
    hasControls:      false,
    hasBorders:       false,
    name:             "__wmi_brand_label__",
    excludeFromExport: false,
  });

  canvas.add(bg, label);
  canvas.bringObjectToFront(bg);
  canvas.bringObjectToFront(label);
  canvas.renderAll();

  return [bg, label];
}

export const exportCanvas = async (
  canvas: fabric.Canvas,
  format: "jpeg" | "png" | "pdf",
  watermark: boolean,
  showBranding?: boolean
): Promise<string> => {
  let wmObjs: fabric.Object[]     = [];
  let brandObjs: fabric.Object[]  = [];

  try {
    canvas.discardActiveObject();
    canvas.renderAll();

    /* ── Premium watermark (diagonal tiled overlay) ── */
    if (watermark) {
      wmObjs = applyFabricWatermark(canvas, fabric);
    }

    /* ── Free-template branding strip at the bottom ── */
    if (showBranding && !watermark) {
      brandObjs = addBrandingStrip(canvas, fabric);
    }

    if (watermark || showBranding) canvas.renderAll();

    let dataUrl = "";
    if (format === "jpeg" || format === "png") {
      try {
        dataUrl = canvas.toDataURL({
          format:     format,
          quality:    format === "jpeg" ? 0.92 : 1,
          multiplier: 3,
        });
      } catch (err) {
        console.warn("CORS error during high quality export, falling back to 1x", err);
        dataUrl = canvas.toDataURL({
          format:     format,
          quality:    format === "jpeg" ? 0.8 : 1,
          multiplier: 1,
        });
      }
    } else if (format === "pdf") {
      dataUrl = canvas.toDataURL({
        format:     "jpeg",
        quality:    0.95,
        multiplier: 3,
      });
    }

    return dataUrl;
  } finally {
    /* ── Always clean up – canvas must be restored to editable state ── */
    if (wmObjs.length > 0)    removeFabricWatermark(canvas, wmObjs);
    if (brandObjs.length > 0) removeFabricWatermark(canvas, brandObjs);
  }
};
