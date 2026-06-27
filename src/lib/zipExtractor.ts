/* =============================================
   ZIP → SUPABASE PROCESSOR
   Extracts a template ZIP and prepares:
    - template.json (Fabric.js canvas)
    - preview image
    - config.json (optional)
    - asset files (PNG/JPG/SVG)
   Returns a ZipPackage ready for supabaseStorage.uploadTemplatePackage()
   ============================================= */

import { v4 as uuidv4 } from "uuid";
import type { ZipPackage } from "./supabaseStorage";
import { rescaleToCanvas } from "./templateProcessor";

export interface ZipValidationResult {
  valid:        boolean;
  errors:       string[];
  warnings:     string[];
  templateName: string;
  category:     string;
  tags:         string[];
}

const IMAGE_EXTS = /\.(png|jpe?g|gif|webp|svg)$/i;
const MIME: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
};

function getMime(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "png";
  return MIME[ext] ?? "application/octet-stream";
}

export async function validateZip(file: File): Promise<ZipValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  let templateName = "Untitled Template";
  let category     = "Wedding";
  const tags: string[] = [];

  if (!file.name.endsWith(".zip")) {
    errors.push("File must be a .zip archive.");
    return { valid: false, errors, warnings, templateName, category, tags };
  }
  if (file.size > 50 * 1024 * 1024) {
    errors.push("ZIP file must be under 50MB.");
    return { valid: false, errors, warnings, templateName, category, tags };
  }

  try {
    const jszipModule = await import("jszip");
    const JSZip = jszipModule.default || jszipModule;
    const buffer = await file.arrayBuffer();
    const zip    = await JSZip.loadAsync(buffer);
    const allFiles = Object.keys(zip.files).filter(k => !zip.files[k].dir);

    // Check template.json exists
    const hasTemplate = allFiles.some(k => k.endsWith("template.json") || (k.endsWith(".json") && !k.endsWith("config.json") && !k.endsWith("meta.json")));
    if (!hasTemplate) errors.push("Missing template JSON in ZIP.");

    // Check preview image
    const hasPreview = allFiles.some(k => /preview\.(jpg|jpeg|png|webp)/i.test(k));
    if (!hasPreview) warnings.push("No preview image found (preview.jpg/png). Template will have no thumbnail.");

    // Read config.json for metadata
    const configKey = allFiles.find(k => k.endsWith("config.json"));
    if (configKey) {
      try {
        const cfg = JSON.parse(await zip.files[configKey].async("text")) as Record<string, unknown>;
        if (cfg.name)     templateName = String(cfg.name);
        if (cfg.category) category     = String(cfg.category);
        if (Array.isArray(cfg.tags)) tags.push(...cfg.tags.map(String));
      } catch { warnings.push("config.json is not valid JSON — ignoring."); }
    }

    // Warn if no assets
    const assetCount = allFiles.filter(k => IMAGE_EXTS.test(k) && !k.includes("preview")).length;
    if (assetCount === 0) warnings.push("No asset images found — this is fine for text-only templates.");

    // Validate template.json is valid Fabric.js JSON
    const templateKey = allFiles.find(k => k.endsWith("template.json"));
    if (templateKey) {
      try {
        const raw = JSON.parse(await zip.files[templateKey].async("text")) as Record<string, unknown>;
        if (!Array.isArray(raw.objects)) errors.push("template.json missing 'objects' array — not a valid Fabric.js JSON.");
      } catch { errors.push("template.json is not valid JSON."); }
    }

  } catch (e) {
    errors.push(`Cannot read ZIP: ${e instanceof Error ? e.message : String(e)}`);
  }

  return { valid: errors.length === 0, errors, warnings, templateName, category, tags };
}

/* ── Extract ZIP → ZipPackage ──
   Generates a unique templateId (UUID) and returns
   a structured package ready for Supabase upload.
   Asset local paths are kept as-is here; supabaseStorage
   will replace them with public URLs after upload.
*/
export async function extractZipPackage(file: File): Promise<ZipPackage> {
  const jszipModule = await import("jszip");
  const JSZip = jszipModule.default || jszipModule;
  const buffer = await file.arrayBuffer();
  const zip    = await JSZip.loadAsync(buffer);
  const allFiles = Object.keys(zip.files).filter(k => !zip.files[k].dir);

  const templateId = uuidv4();

  // ── Find & parse template.json ──
  const templateKey = allFiles.find(k => k.endsWith("template.json"))!;
  let templateJson = JSON.parse(await zip.files[templateKey].async("text")) as Record<string, unknown>;

  // ── Normalise alternative template.json formats ───────────────
  // Format A (recommended): top-level width/height (Fabric.js native)
  //   { "width": 1500, "height": 2100, "objects": [...] }
  // Format B (Canva-style): canvas wrapper
  //   { "canvas": { "width": 1080, "height": 1920 }, "objects": [...] }
  // → Promote canvas.width/height to top-level so rest of the pipeline
  //   can treat both formats identically.
  if (templateJson.canvas && typeof templateJson.canvas === "object") {
    const canvasMeta = templateJson.canvas as Record<string, unknown>;
    if (!templateJson.width  && canvasMeta.width)  templateJson.width  = canvasMeta.width;
    if (!templateJson.height && canvasMeta.height) templateJson.height = canvasMeta.height;
    // Remove the wrapper so Fabric.js doesn't trip over it
    const { canvas: _canvas, ...rest } = templateJson;
    templateJson = rest;
  }

  // ── Promote editable / editableColor flags ─────────────────────
  // Objects with "editable": true → ensure selectable = true
  // Objects with "editableColor": true → flag preserved for editor UI
  // (The editor's smart-field detection uses object.name to identify fields)
  if (Array.isArray(templateJson.objects)) {
    templateJson.objects = (templateJson.objects as Record<string, unknown>[]).map(obj => {
      const o = { ...obj };
      if (o.editable === true)      o.selectable = true;
      if (o.editableColor === true) (o as any).__editableColor = true;
      return o;
    });
  }

  // Force canvas to standard 1500x2100
  // rescaleToCanvas will proportionally scale the objects to fit within this box without distortion
  const fromW = templateJson.width as number || 1500;
  const fromH = templateJson.height as number || 2100;
  const targetW = 1500;
  const targetH = 2100;
  
  if (Array.isArray(templateJson.objects)) {
    templateJson.objects = rescaleToCanvas(templateJson.objects as any[], fromW, fromH, targetW, targetH);
  }
  
  if (templateJson.backgroundImage && typeof templateJson.backgroundImage === 'object') {
    const bg = templateJson.backgroundImage as Record<string, any>;
    bg._isStretchedBg = true;
    if (typeof bg.width === 'number') bg.scaleX = Math.round((targetW / bg.width) * 10000) / 10000;
    if (typeof bg.height === 'number') bg.scaleY = Math.round((targetH / bg.height) * 10000) / 10000;
    bg.left = 0;
    bg.top = 0;
  }
  
  templateJson.width  = targetW;
  templateJson.height = targetH;

  // ── Find preview image ──
  const previewKey = allFiles.find(k => /preview\.(jpg|jpeg|png|webp)/i.test(k));
  let previewFile: ZipPackage["previewFile"] = null;
  if (previewKey) {
    const previewBuf = await zip.files[previewKey].async("arraybuffer");
    const name = previewKey.split("/").pop()!;
    previewFile = { name, buffer: previewBuf, mime: getMime(name) };
  }

  // ── Find config.json ──
  const configKey = allFiles.find(k => k.endsWith("config.json"));
  let configJson: Record<string, unknown> | null = null;
  if (configKey) {
    try { configJson = JSON.parse(await zip.files[configKey].async("text")); } catch { /* ignore */ }
  }

  // ── Collect all asset images (excluding preview) ──
  const assetKeys = allFiles.filter(k =>
    IMAGE_EXTS.test(k) && !k.endsWith(previewKey ?? "__none__")
  );

  const assets: ZipPackage["assets"] = [];
  for (const key of assetKeys) {
    const buf  = await zip.files[key].async("arraybuffer");
    const name = key.split("/").pop()!;
    // localPath is how it appears in template.json (e.g. "assets/ganesh.png" or just "ganesh.png")
    const localPath = key.includes("/") ? key : `assets/${name}`;
    assets.push({ name, buffer: buf, mime: getMime(name), localPath });
  }

  return { templateId, templateJson, previewFile, configJson, assets };
}
