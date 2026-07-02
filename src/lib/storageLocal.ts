import fs from "fs";
import path from "path";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function getLocalPath(storagePath: string): string {
  return path.join(UPLOAD_ROOT, storagePath);
}

export interface UploadedTemplate {
  templateId: string;
  templateUrl: string;
  previewUrl: string;
  configUrl: string | null;
  assetUrls: Record<string, string>;
}

export interface UploadProgress {
  stage: "extracting" | "uploading" | "saving" | "done" | "error";
  step: string;
  percent: number;
}

export interface ZipPackage {
  templateId: string;
  templateJson: Record<string, unknown>;
  previewFile: { name: string; buffer: ArrayBuffer; mime: string } | null;
  configJson: Record<string, unknown> | null;
  assets: Array<{ name: string; buffer: ArrayBuffer; mime: string; localPath: string }>;
}

export async function uploadFile(storagePath: string, buffer: ArrayBuffer, _contentType?: string): Promise<string> {
  const localPath = getLocalPath(storagePath);
  ensureDir(path.dirname(localPath));
  fs.writeFileSync(localPath, Buffer.from(buffer));
  return getPublicUrl(storagePath);
}

export async function uploadText(storagePath: string, text: string, _contentType = "application/json"): Promise<string> {
  const localPath = getLocalPath(storagePath);
  ensureDir(path.dirname(localPath));
  fs.writeFileSync(localPath, text, "utf-8");
  return getPublicUrl(storagePath);
}

export async function uploadBase64ToSupabase(storagePath: string, base64: string): Promise<string> {
  const [header, data] = base64.split(",");
  if (!data) throw new Error("Invalid base64 string");
  const byteCharacters = atob(data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
  const byteArray = new Uint8Array(byteNumbers);
  return uploadFile(storagePath, byteArray.buffer, header.match(/:(.*?);/)?.[1] || "image/png");
}

export function getPublicUrl(storagePath: string): string {
  return `/uploads/${storagePath.replace(/\\/g, "/")}`;
}

export async function deleteTemplateFiles(templateId: string): Promise<void> {
  const templateDir = getLocalPath(templateId);
  if (!fs.existsSync(templateDir)) return;

  const files = fs.readdirSync(templateDir);
  for (const file of files) {
    const fullPath = path.join(templateDir, file);
    if (fs.statSync(fullPath).isFile()) {
      fs.unlinkSync(fullPath);
    } else if (fs.statSync(fullPath).isDirectory() && file === "assets") {
      const assets = fs.readdirSync(fullPath);
      for (const asset of assets) {
        fs.unlinkSync(path.join(fullPath, asset));
      }
      fs.rmdirSync(fullPath);
    }
  }
  fs.rmdirSync(templateDir);
}

export async function uploadTemplatePackage(
  pkg: ZipPackage,
  onProgress?: (p: UploadProgress) => void
): Promise<UploadedTemplate> {
  const { templateId } = pkg;
  const report = (stage: UploadProgress["stage"], step: string, percent: number) =>
    onProgress?.({ stage, step, percent });

  const assetUrls: Record<string, string> = {};

  if (pkg.assets.length > 0) {
    report("uploading", "Uploading assets…", 10);
    for (let i = 0; i < pkg.assets.length; i++) {
      const asset = pkg.assets[i];
      const storagePath = `${templateId}/assets/${asset.name}`;
      const url = await uploadFile(storagePath, asset.buffer, asset.mime);
      assetUrls[asset.localPath] = url;
      assetUrls[asset.name] = url;
      report("uploading", `Uploading ${asset.name}…`, 10 + Math.round((i + 1) / pkg.assets.length * 40));
    }
  }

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
  if (templateClone.background && typeof templateClone.background === "object") {
    patchSrc(templateClone.background as Record<string, unknown>);
  }
  if (templateClone.backgroundImage && typeof templateClone.backgroundImage === "object") {
    patchSrc(templateClone.backgroundImage as Record<string, unknown>);
  }
  const patchedJson = templateClone;

  report("uploading", "Uploading template.json…", 60);
  const templateUrl = await uploadText(`${templateId}/template.json`, JSON.stringify(patchedJson));

  let previewUrl = "";
  if (pkg.previewFile) {
    report("uploading", `Uploading ${pkg.previewFile.name}…`, 75);
    previewUrl = await uploadFile(`${templateId}/${pkg.previewFile.name}`, pkg.previewFile.buffer, pkg.previewFile.mime);
  }

  let configUrl: string | null = null;
  if (pkg.configJson) {
    report("uploading", "Uploading config.json…", 88);
    configUrl = await uploadText(`${templateId}/config.json`, JSON.stringify(pkg.configJson));
  }

  report("saving", "Saving metadata…", 95);

  return { templateId, templateUrl, previewUrl, configUrl, assetUrls };
}

export { getPublicUrl as resolvePublicUrl };
