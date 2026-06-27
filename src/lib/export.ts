/* ========================================
   Wish me Invites - EXPORT SYSTEM
   PNG, JPG, PDF export from Fabric.js canvas
   ======================================== */

import type { ExportFormat } from "./types";
import { Canvas } from "fabric";

/**
 * Export the Fabric.js canvas to an image/PDF
 */
export async function exportCanvas(
  canvas: Canvas,
  format: ExportFormat,
  quality: number = 1,
  multiplier: number = 2
): Promise<void> {
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `WishmeInvites-Invitation-${timestamp}`;

  // Deselect all objects before export
  canvas.discardActiveObject();
  canvas.renderAll();

  if (format === "pdf") {
    await exportAsPDF(canvas, filename, multiplier);
  } else {
    exportAsImage(canvas, format, filename, quality, multiplier);
  }
}

function exportAsImage(
  canvas: Canvas,
  format: "png" | "jpg",
  filename: string,
  quality: number,
  multiplier: number
): void {
  const mimeType = format === "png" ? "image/png" : "image/jpeg";
  const ext = format === "png" ? "png" : "jpg";

  const dataUrl = canvas.toDataURL({
    format: format === "jpg" ? "jpeg" : "png",
    quality,
    multiplier,
  });

  downloadDataUrl(dataUrl, `${filename}.${ext}`);
}

async function exportAsPDF(
  canvas: Canvas,
  filename: string,
  multiplier: number
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const dataUrl = canvas.toDataURL({
    format: "png",
    quality: 1,
    multiplier,
  });

  const canvasWidth = canvas.getWidth();
  const canvasHeight = canvas.getHeight();

  // Calculate PDF dimensions (in mm, assuming 96 DPI)
  const pdfWidth = (canvasWidth * 25.4) / 96;
  const pdfHeight = (canvasHeight * 25.4) / 96;

  const orientation = pdfHeight > pdfWidth ? "portrait" : "landscape";

  const pdf = new jsPDF({
    orientation,
    unit: "mm",
    format: [pdfWidth, pdfHeight],
  });

  pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight);
  pdf.save(`${filename}.pdf`);
}

function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Get a thumbnail data URL from the canvas
 */
export function getCanvasThumbnail(
  canvas: Canvas,
  maxWidth: number = 400
): string {
  canvas.discardActiveObject();
  canvas.renderAll();

  const scale = maxWidth / canvas.getWidth();

  return canvas.toDataURL({
    format: "png",
    quality: 0.8,
    multiplier: scale,
  });
}
