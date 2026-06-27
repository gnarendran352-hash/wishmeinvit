/* ========================================
   UNIVERSAL TEMPLATE CONVERTER
   Converts PPTX / SVG / JSON / PNG/JPG
   → Fabric.js JSON (1080×1920 base coords)
   Everything becomes editable in editor.
   ======================================== */

import { convertPptxToFabric, type ConversionResult } from "./pptxConverter";
import { convertSvgToFabric }                         from "./svgConverter";
import { normalizeJsonToFabric }                      from "./jsonConverter";
import { convertImageToFabric }                       from "./imageConverter";

export type { ConversionResult };

export async function convertToFabricJSON(
  file: File
): Promise<ConversionResult> {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (name.endsWith(".pptx") || name.endsWith(".ppt") ||
      type.includes("presentationml")) {
    return convertPptxToFabric(file);
  }

  if (name.endsWith(".svg") || type === "image/svg+xml") {
    const text = await file.text();
    return convertSvgToFabric(text);
  }

  if (name.endsWith(".json") || type === "application/json") {
    const text = await file.text();
    return normalizeJsonToFabric(text);
  }

  if (type.startsWith("image/")) {
    return convertImageToFabric(file);
  }

  throw new Error(`Unsupported file type: ${file.type || name}`);
}
