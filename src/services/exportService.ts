import { applyFabricWatermark, removeFabricWatermark } from "../utils/watermark";
import * as fabric from "fabric";

export const exportCanvas = async (
  canvas: fabric.Canvas,
  format: "jpeg" | "png" | "pdf",
  watermark: boolean
): Promise<string> => {
  let wmObjs: fabric.Object[] = [];

  try {
    canvas.discardActiveObject();
    canvas.renderAll();

    if (watermark) {
      wmObjs = applyFabricWatermark(canvas, fabric);
      canvas.renderAll();
    }

    let dataUrl = "";
    if (format === "jpeg" || format === "png") {
      try {
        dataUrl = canvas.toDataURL({
          format: format,
          quality: format === "jpeg" ? 0.92 : 1,
          multiplier: 2, // High quality export
        });
      } catch (err) {
        console.warn("CORS error during high quality export, falling back to 1x", err);
        dataUrl = canvas.toDataURL({
          format: format,
          quality: format === "jpeg" ? 0.8 : 1,
          multiplier: 1,
        });
      }
    } else if (format === "pdf") {
      // PDF generation is typically handled elsewhere or using jsPDF + html2canvas
      // For this demo, we'll return a JPEG dataURL and let the caller wrap it in jsPDF
      dataUrl = canvas.toDataURL({
        format: "jpeg",
        quality: 0.92,
        multiplier: 2,
      });
    }

    return dataUrl;
  } finally {
    if (watermark && wmObjs.length > 0) {
      removeFabricWatermark(canvas, wmObjs);
    }
  }
};
