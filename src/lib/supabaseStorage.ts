/* =============================================
   SUPABASE STORAGE — Template File Upload
   Uploads extracted ZIP contents to Supabase Storage.
   Bucket: "templates"  (must be public)
   ============================================= */

import { supabase, STORAGE_BUCKET } from "./supabase";

export interface UploadedTemplate {
  templateId:  string;
  templateUrl: string;   // Supabase public URL for template.json
  previewUrl:  string;   // Supabase public URL for preview image
  configUrl:   string | null;
  assetUrls:   Record<string, string>; // filename → public URL
}

export interface UploadProgress {
  stage:    "extracting" | "uploading" | "saving" | "done" | "error";
  step:     string;
  percent:  number;
}

/* ── Upload a single file buffer to Supabase Storage ── */
async function uploadFile(
  path: string,
  buffer: ArrayBuffer,
  contentType: string
): Promise<string> {
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, buffer, { contentType, upsert: true });

  if (error) throw new Error(`Upload failed for ${path}: ${error.message}`);

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* ── Upload a text/JSON string ── */
async function uploadText(path: string, text: string, contentType = "application/json"): Promise<string> {
  const encoder = new TextEncoder();
  return uploadFile(path, encoder.encode(text).buffer as ArrayBuffer, contentType);
}

/* ── Upload a Base64 string directly ── */
export async function uploadBase64ToSupabase(path: string, base64: string): Promise<string> {
  // Strip "data:image/png;base64," prefix
  const [header, data] = base64.split(",");
  if (!data) throw new Error("Invalid base64 string");
  
  const mimeMatch = header.match(/:(.*?);/);
  const contentType = mimeMatch ? mimeMatch[1] : "image/png";

  // Convert base64 to ArrayBuffer
  const byteCharacters = atob(data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  
  return uploadFile(path, byteArray.buffer as ArrayBuffer, contentType);
}

/* ── Get public URL for an existing path ── */
export function getPublicUrl(path: string): string {
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* ── Delete all files for a template ── */
export async function deleteTemplateFiles(templateId: string): Promise<void> {
  // List all files under templates/{templateId}/
  const { data: files } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(templateId, { limit: 200 });

  if (!files?.length) return;

  // Also list assets subfolder
  const { data: assetFiles } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(`${templateId}/assets`, { limit: 200 });

  const paths: string[] = [
    ...files.filter(f => f.name && !f.name.endsWith("/")).map(f => `${templateId}/${f.name}`),
    ...(assetFiles ?? []).filter(f => f.name && !f.name.endsWith("/")).map(f => `${templateId}/assets/${f.name}`),
  ];

  if (paths.length > 0) {
    await supabase.storage.from(STORAGE_BUCKET).remove(paths);
  }
}

/* ── Main upload pipeline ──
   Accepts a parsed ZipPackage and uploads everything to Supabase.
   onProgress is called at each stage.
*/
export interface ZipPackage {
  templateId:   string;
  templateJson: Record<string, unknown>; // already has asset paths replaced
  previewFile:  { name: string; buffer: ArrayBuffer; mime: string } | null;
  configJson:   Record<string, unknown> | null;
  assets:       Array<{ name: string; buffer: ArrayBuffer; mime: string; localPath: string }>;
}

export async function uploadTemplatePackage(
  pkg: ZipPackage,
  onProgress?: (p: UploadProgress) => void
): Promise<UploadedTemplate> {
  const { templateId } = pkg;
  const report = (stage: UploadProgress["stage"], step: string, percent: number) =>
    onProgress?.({ stage, step, percent });

  const assetUrls: Record<string, string> = {};

  // ── Step 1: Upload asset images ──
  if (pkg.assets.length > 0) {
    report("uploading", "Uploading assets…", 10);
    for (let i = 0; i < pkg.assets.length; i++) {
      const asset = pkg.assets[i];
      const path  = `${templateId}/assets/${asset.name}`;
      const url   = await uploadFile(path, asset.buffer, asset.mime);
      assetUrls[asset.localPath] = url;
      assetUrls[asset.name]      = url;
      report("uploading", `Uploading ${asset.name}…`, 10 + Math.round((i + 1) / pkg.assets.length * 40));
    }
  }

  // ── Step 2: Patch asset URLs in template JSON ──
  // Only replace "src" field values to avoid corrupting non-src text
  report("uploading", "Patching asset URLs in template.json…", 55);
  const templateClone = JSON.parse(JSON.stringify(pkg.templateJson)) as Record<string, unknown>;
  const urlLookup = new Map<string, string>();
  for (const [local, publicUrl] of Object.entries(assetUrls)) {
    const filename = local.split("/").pop() ?? local;
    urlLookup.set(local.toLowerCase(), publicUrl);
    urlLookup.set(filename.toLowerCase(), publicUrl);
    urlLookup.set(`assets/${filename.toLowerCase()}`, publicUrl);
  }
  function patchSrc(obj: Record<string, unknown>): void {
    const src = obj.src as string | undefined;
    if (src && urlLookup.has(src.toLowerCase())) {
      obj.src = urlLookup.get(src.toLowerCase());
    }
    const children = obj.objects as Record<string, unknown>[] | undefined;
    if (children) {
      for (const child of children) patchSrc(child);
    }
  }
  const objects = templateClone.objects as Record<string, unknown>[] | undefined;
  if (objects) {
    for (const obj of objects) patchSrc(obj);
  }
  // Also patch background if it's an image object
  if (templateClone.background && typeof templateClone.background === "object") {
    patchSrc(templateClone.background as Record<string, unknown>);
  }
  if (templateClone.backgroundImage && typeof templateClone.backgroundImage === "object") {
    patchSrc(templateClone.backgroundImage as Record<string, unknown>);
  }
  const patchedJson = templateClone;

  // ── Step 3: Upload template.json ──
  report("uploading", "Uploading template.json…", 60);
  const templateUrl = await uploadText(`${templateId}/template.json`, JSON.stringify(patchedJson));

  // ── Step 4: Upload preview image ──
  let previewUrl = "";
  if (pkg.previewFile) {
    report("uploading", `Uploading ${pkg.previewFile.name}…`, 75);
    previewUrl = await uploadFile(
      `${templateId}/${pkg.previewFile.name}`,
      pkg.previewFile.buffer,
      pkg.previewFile.mime
    );
  }

  // ── Step 5: Upload config.json (optional) ──
  let configUrl: string | null = null;
  if (pkg.configJson) {
    report("uploading", "Uploading config.json…", 88);
    configUrl = await uploadText(`${templateId}/config.json`, JSON.stringify(pkg.configJson));
  }

  report("saving", "Saving metadata…", 95);

  return { templateId, templateUrl, previewUrl, configUrl, assetUrls };
}
