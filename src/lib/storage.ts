/* ========================================
   WISH ME INVITES - STORAGE STUB
   Firebase Storage is not enabled.
   This file is a placeholder for future use.
   Currently the platform uses base64 encoding
   inside Firestore documents.
   ======================================== */

/** Check if a string is a base64 data URL */
export function isBase64(str: string): boolean {
  return typeof str === "string" && str.startsWith("data:");
}

/** Convert base64 data URL to a Blob */
export function base64ToBlob(dataUrl: string): { blob: Blob; mimeType: string } {
  const [header, data] = dataUrl.split(",");
  const mimeType = header.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const byteString = atob(data);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
  return { blob: new Blob([ab], { type: mimeType }), mimeType };
}

// No-op stubs — will be replaced when storage is enabled
export async function uploadFileToStorage(_file: File | Blob, _path: string): Promise<string> {
  throw new Error("Storage not enabled. Enable Firebase Storage first.");
}

export async function uploadBase64ToStorage(_base64: string, _path: string): Promise<string> {
  throw new Error("Storage not enabled. Enable Firebase Storage first.");
}

export async function deleteFromStorage(_path: string): Promise<void> {
  // No-op
}

export async function uploadTemplateImage(_file: File | Blob, _id: string, _type: string): Promise<string> {
  throw new Error("Storage not enabled.");
}

export async function uploadInvitationPreview(_base64: string, _id: string): Promise<string> {
  throw new Error("Storage not enabled.");
}

export async function uploadInvitationOgImage(_base64: string, _id: string): Promise<string> {
  throw new Error("Storage not enabled.");
}

export async function uploadElement(_file: File, _id: string): Promise<string> {
  throw new Error("Storage not enabled.");
}

export async function uploadCanvasImages(canvasJsonString: string, _invitationId: string): Promise<string> {
  // No-op: return as-is (base64 stays in Firestore)
  return canvasJsonString;
}
