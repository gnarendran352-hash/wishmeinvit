/* ========================================
   WEDDINGCRAFT - FIRESTORE-ONLY SAVE SYSTEM
   No Firebase Storage. No billing required.
   Images compressed + stored inline in Firestore.
   ======================================== */

import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type { InvitationMetadata, MenuItem, SocialLink } from "./types";


/* ── Types ── */

export interface FirestoreInvitation {
  templateId: string;
  canvasJson: string;       // Serialized Fabric.js canvas (images compressed)
  canvasWidth: number;     // Canvas pixel width used in editor
  canvasHeight: number;    // Canvas pixel height used in editor
  previewData: string;     // High-quality thumbnail (base64 JPEG)
  metadata: InvitationMetadata;
  invitationUrl: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  // Premium watermark flag: true = invitation saved without paying for a premium template.
  // PublicCardPage reads this to overlay a CSS watermark over the canvas.
  watermarked?: boolean;
  isPremium?: boolean;
}

export interface SaveResult {
  success: boolean;
  invitationId: string;
  publicUrl: string;
  error?: string;
}

/* ── Limits ── */
const MAX_DOC_BYTES = 900_000;
 const MAX_IMAGE_PX  = 600;
 const JPEG_QUALITY  = 0.65;
 const PREVIEW_PX    = 720;    // Higher quality preview
 const PREVIEW_QUAL  = 0.82;   // Better JPEG quality for card display

/* ── Helpers ── */

/** Secure 10-char alphanumeric ID */
function generateId(length = 10): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join("");
}

/**
 * Compress a base64 data URL using a canvas element.
 * Returns a compressed JPEG data URL.
 */
export function compressImage(
  dataUrl: string,
  maxPx = MAX_IMAGE_PX,
  quality = JPEG_QUALITY
): Promise<string> {
  // SVG data URLs cannot be reliably drawn to canvas — skip compression
  if (dataUrl.startsWith("data:image/svg")) return Promise.resolve(dataUrl);

  return new Promise((resolve) => {
    // Safety timeout: if image never loads, resolve with original
    const timer = setTimeout(() => {
      console.warn("⚠️ compressImage timed out — keeping original");
      resolve(dataUrl);
    }, 8_000);

    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width  = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(dataUrl); return; }

      ctx.drawImage(img, 0, 0, w, h);
      const compressed = canvas.toDataURL("image/jpeg", quality);
      resolve(compressed);
    };
    img.onerror = () => { clearTimeout(timer); resolve(dataUrl); };
    img.src = dataUrl;
  });
}

/**
 * Compress the preview thumbnail to a small JPEG.
 */
async function compressPreview(dataUrl: string): Promise<string> {
  try {
    return await compressImage(dataUrl, PREVIEW_PX, PREVIEW_QUAL);
  } catch {
    return "";
  }
}

/**
 * Walk through all Fabric.js canvas objects.
 * For each image object with a base64 src, compress it.
 * Returns updated canvas JSON string.
 */
async function compressCanvasImages(canvasJson: string): Promise<{
  json: string;
  imageCount: number;
  totalSavedBytes: number;
}> {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(canvasJson);
  } catch {
    return { json: canvasJson, imageCount: 0, totalSavedBytes: 0 };
  }

  const objects = parsed.objects as Record<string, unknown>[] | undefined;
  if (!Array.isArray(objects)) {
    return { json: canvasJson, imageCount: 0, totalSavedBytes: 0 };
  }

  let imageCount = 0;
  let totalSavedBytes = 0;

  /** Get the natural pixel dimensions of a data URL */
  const getNaturalSize = (dataUrl: string): Promise<{ w: number; h: number }> =>
    new Promise((resolve) => {
      const t = setTimeout(() => resolve({ w: 0, h: 0 }), 5000);
      const img = new Image();
      img.onload  = () => { clearTimeout(t); resolve({ w: img.naturalWidth, h: img.naturalHeight }); };
      img.onerror = () => { clearTimeout(t); resolve({ w: 0, h: 0 }); };
      img.src = dataUrl;
    });

  for (let i = 0; i < objects.length; i++) {
    const obj = objects[i];
    const src = obj.src as string | undefined;

    if (obj.type === "image" && typeof src === "string" && src.startsWith("data:")) {
      const originalSize = src.length;
      // Use larger limit for background images to keep quality better
      const isBg = obj.name === "bg-image" || obj.name === "background" || obj.name === "bg";
      const maxPx  = isBg ? 900 : MAX_IMAGE_PX;
      const quality = isBg ? 0.82 : JPEG_QUALITY;

      try {
        const compressed = await compressImage(src, maxPx, quality);
        const { w: newW, h: newH } = await getNaturalSize(compressed);

        // Recalculate scaleX/scaleY to preserve canvas coverage after compression
        const oldW  = (obj.width  as number) || 0;
        const oldH  = (obj.height as number) || 0;
        const oldSX = (obj.scaleX as number) || 1;
        const oldSY = (obj.scaleY as number) || 1;

        const updated: Record<string, unknown> = { ...obj, src: compressed };
        if (newW > 0 && newH > 0 && oldW > 0 && oldH > 0) {
          // Covered area on canvas = oldW × oldSX (pixels), keep the same after compression
          updated.width  = newW;
          updated.height = newH;
          updated.scaleX = (oldW * oldSX) / newW;
          updated.scaleY = (oldH * oldSY) / newH;
        } else if (newW > 0 && newH > 0) {
          // No prior dimensions — just update the size
          updated.width  = newW;
          updated.height = newH;
        }

        objects[i] = updated;
        const saved = originalSize - compressed.length;
        if (saved > 0) totalSavedBytes += saved;
        imageCount++;
        console.log(
          `  🖼️  Image ${i} (${isBg ? "bg" : "deco"}): ` +
          `${Math.round(originalSize / 1024)}KB → ${Math.round(compressed.length / 1024)}KB ` +
          `(${newW}×${newH}px, scaleX=${Number(updated.scaleX).toFixed(3)})`
        );
      } catch (err) {
        console.warn(`  ⚠️  Could not compress image ${i}:`, err);
      }
    }
  }

  parsed.objects = objects;
  return {
    json: JSON.stringify(parsed),
    imageCount,
    totalSavedBytes,
  };
}

/**
 * Emergency: aggressively re-compress images to fit Firestore 1MB limit.
 * Three passes of increasing compression before removing objects as last resort.
 * NEVER sets src to "" — that causes blank images on the card page.
 */
async function emergencyRecompressImages(canvasJson: string, targetBytes: number): Promise<string> {
  const passes: [number, number][] = [[300, 0.55], [200, 0.45], [140, 0.35]];

  for (const [maxPx, quality] of passes) {
    try {
      const parsed = JSON.parse(canvasJson) as Record<string, unknown>;
      const objects = parsed.objects as Record<string, unknown>[] | undefined;
      if (!Array.isArray(objects)) return canvasJson;

      const recompressed = await Promise.all(
        objects.map(async (obj) => {
          const src = obj.src as string | undefined;
          if (obj.type === "image" && typeof src === "string" && src.startsWith("data:")) {
            try {
              return { ...obj, src: await compressImage(src, maxPx, quality) };
            } catch {
              return obj;
            }
          }
          return obj;
        })
      );
      parsed.objects = recompressed;
      const attempt = JSON.stringify(parsed);
      if (attempt.length < targetBytes) {
        console.log(`✅ Emergency recompressed at ${maxPx}px/q${quality}: ${Math.round(attempt.length / 1024)}KB`);
        return attempt;
      }
    } catch { /* continue to next pass */ }
  }

  // Absolute last resort: remove image objects entirely (don't blank src)
  try {
    const parsed = JSON.parse(canvasJson) as Record<string, unknown>;
    const objects = parsed.objects as Record<string, unknown>[] | undefined;
    if (!Array.isArray(objects)) return canvasJson;
    parsed.objects = objects.filter(
      (obj) => !(obj.type === "image" && typeof obj.src === "string" && obj.src.startsWith("data:"))
    );
    console.warn("⚠️ Images removed entirely to fit Firestore limit.");
    return JSON.stringify(parsed);
  } catch {
    return canvasJson;
  }
}

/* ── Main Save Function ── */

/**
 * Firestore-only save pipeline (no Firebase Storage, no billing):
 *
 * 1. Generate unique invitation ID
 * 2. Compress all base64 images inside canvas JSON
 * 3. Compress preview thumbnail
 * 4. Check total payload size (Firestore 1MB guard)
 * 5. Write Firestore document
 * 6. Update document with public URL
 * 7. Return { invitationId, publicUrl }
 */
export async function saveInvitationToFirebase(
  templateId: string,
  canvasJsonRaw: string,
  metadata: InvitationMetadata,
  previewDataUrl: string,
  canvasWidth: number = 432,
  canvasHeight: number = 768,
  watermarked = false,
  isPremium = false,
): Promise<SaveResult> {
  // 30-second hard timeout — if anything hangs (network, stuck compression), reject clearly
  const SAVE_TIMEOUT_MS = 30_000;
  const timeoutPromise = new Promise<SaveResult>((_, reject) =>
    setTimeout(() => reject(new Error("Save timed out after 30s. Check your connection and try again.")), SAVE_TIMEOUT_MS)
  );

  return Promise.race([_doSave(templateId, canvasJsonRaw, metadata, previewDataUrl, canvasWidth, canvasHeight, watermarked, isPremium), timeoutPromise]);
}

async function _doSave(
  templateId: string,
  canvasJsonRaw: string,
  metadata: InvitationMetadata,
  previewDataUrl: string,
  canvasWidth: number,
  canvasHeight: number,
  watermarked = false,
  isPremium = false,
): Promise<SaveResult> {
  const invitationId = generateId(10);
  // Always use the real browser origin so card links work on any domain.
  // window.location.origin is available client-side (where saving always happens).
  // Fall back to env var only during SSR (which never actually runs this function).
  const SITE_URL =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "https://wedding-i.web.app");
  const publicUrl = `${SITE_URL}/card/${invitationId}`;

  console.log("💾 Saving invitation...", { invitationId, templateId });

  try {
    // ── Step 1: Compress canvas images ──
    console.log("🗜️  Compressing canvas images...");
    const { json: compressedJson, imageCount, totalSavedBytes } =
      await compressCanvasImages(canvasJsonRaw);

    if (imageCount > 0) {
      console.log(
        `✅ Compressed ${imageCount} image(s), saved ${Math.round(totalSavedBytes / 1024)}KB`
      );
    }

    // ── Step 2: Compress preview thumbnail ──
    console.log("📸 Compressing preview thumbnail...");
    const compressedPreview = await compressPreview(previewDataUrl);
    console.log(`✅ Preview: ${Math.round(compressedPreview.length / 1024)}KB`);

    // ── Step 3: Check document size ──
    let finalCanvasJson = compressedJson;
    const docSizeEstimate =
      finalCanvasJson.length + compressedPreview.length + 10_000; // 10KB headroom

    if (docSizeEstimate > MAX_DOC_BYTES) {
      console.warn(
        `⚠️ Document too large (${Math.round(docSizeEstimate / 1024)}KB). Running emergency recompression...`
      );
      const targetBytes = MAX_DOC_BYTES - compressedPreview.length - 10_000;
      finalCanvasJson = await emergencyRecompressImages(compressedJson, targetBytes);

      const newSize = finalCanvasJson.length + compressedPreview.length + 10_000;
      if (newSize > MAX_DOC_BYTES) {
        throw new Error(
          `Invitation is too large to save (${Math.round(newSize / 1024)}KB). ` +
          `Please remove uploaded photos and try again.`
        );
      }
    }

    // ── Step 4: Write to Firestore ──
    console.log("📝 Creating Firestore document...");
    const docRef = doc(db, "invitations", invitationId);

    const firestoreData: FirestoreInvitation & { watermarked?: boolean; isPremium?: boolean } = {
      templateId,
      canvasJson: finalCanvasJson,
      canvasWidth,
      canvasHeight,
      previewData: compressedPreview,
      metadata: {
        brideName:    metadata.brideName    || "",
        groomName:    metadata.groomName    || "",
        weddingDate:  metadata.weddingDate  || "",
        venue:        metadata.venue        || "",
        venueAddress: metadata.venueAddress || "",
        mapsUrl:      metadata.mapsUrl      || "",
      },
      invitationUrl: publicUrl,
      createdAt: serverTimestamp() as Timestamp,
      updatedAt: serverTimestamp() as Timestamp,
      // Premium watermark fields
      ...(isPremium  ? { isPremium:   true }        : {}),
      ...(watermarked ? { watermarked: true }        : {}),
    };

    await setDoc(docRef, firestoreData);
    console.log("✅ Firestore document created. Document ID:", invitationId);
    console.log("🔗 Generating URL:", publicUrl);
    console.log("🎉 Invitation Saved Successfully.");

    return { success: true, invitationId, publicUrl };

  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("❌ Save failed:", message);
    return { success: false, invitationId: "", publicUrl: "", error: message };
  }
}

/* ── Read Function ── */

/**
 * Load a public invitation from Firestore.
 * No authentication required.
 */
export async function getInvitationFromFirebase(
  invitationId: string
): Promise<FirestoreInvitation | null> {
  if (!invitationId || invitationId === "demo") return null;

  try {
    console.log("📖 Reading invitation:", invitationId);
    const docRef  = doc(db, "invitations", invitationId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      console.warn("⚠️  Invitation not found:", invitationId);
      return null;
    }

    console.log("✅ Invitation loaded:", invitationId);
    return docSnap.data() as FirestoreInvitation;
  } catch (error) {
    console.error("❌ Failed to load invitation:", error);
    return null;
  }
}

// ============================================================
// CMS PAGE MANAGEMENT FUNCTIONS
// ============================================================

import {
  collection, addDoc, getDocs, query as fsQuery,
  where, orderBy as fsOrderBy, increment,
  deleteDoc,
} from "firebase/firestore";
import type { CmsPage, PageStatus, SiteConfig } from "./types";

function newPageId(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return "page_" + Array.from(arr, n => chars[n % chars.length]).join("");
}

/** Create a new CMS page. Returns the generated page ID. */
export async function createCmsPage(
  data: Omit<CmsPage, "id" | "createdAt" | "updatedAt" | "publishedAt" | "deletedAt" | "viewCount">
): Promise<string> {
  const id = newPageId();
  await setDoc(doc(db, "pages", id), {
    ...data,
    id,
    viewCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: null,
    deletedAt: null,
  });
  return id;
}

/** Update any fields of an existing CMS page. */
export async function updateCmsPage(
  id: string,
  data: Partial<Omit<CmsPage, "id" | "createdAt">>
): Promise<void> {
  await updateDoc(doc(db, "pages", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/** Get a page by its public slug. Returns null if not found. */
export async function getCmsPageBySlug(slug: string): Promise<CmsPage | null> {
  const q = fsQuery(collection(db, "pages"), where("slug", "==", slug));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].data() as CmsPage;
}

/** Get a page by its Firestore doc ID. */
export async function getCmsPageById(id: string): Promise<CmsPage | null> {
  const snap = await getDoc(doc(db, "pages", id));
  if (!snap.exists()) return null;
  return snap.data() as CmsPage;
}

/** Get all CMS pages (admin only — includes all statuses). */
export async function getAllCmsPages(): Promise<CmsPage[]> {
  const q = fsQuery(collection(db, "pages"), fsOrderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as CmsPage);
}

/** Soft-delete: sets status to "deleted" + records deletedAt timestamp. */
export async function softDeleteCmsPage(id: string): Promise<void> {
  await updateDoc(doc(db, "pages", id), {
    status: "deleted" as PageStatus,
    deletedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Restore a soft-deleted page back to "draft". */
export async function restoreCmsPage(id: string): Promise<void> {
  await updateDoc(doc(db, "pages", id), {
    status: "draft" as PageStatus,
    deletedAt: null,
    updatedAt: serverTimestamp(),
  });
}

/** Permanently delete a page from Firestore. */
export async function permanentlyDeleteCmsPage(id: string): Promise<void> {
  await deleteDoc(doc(db, "pages", id));
}

/** Publish a page: sets status to "published" + records publishedAt. */
export async function publishCmsPage(id: string): Promise<void> {
  await updateDoc(doc(db, "pages", id), {
    status: "published" as PageStatus,
    publishedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Unpublish a page: reverts it to "draft". */
export async function unpublishCmsPage(id: string): Promise<void> {
  await updateDoc(doc(db, "pages", id), {
    status: "draft" as PageStatus,
    updatedAt: serverTimestamp(),
  });
}

/** Increment the view count for a public page. */
export async function incrementPageViewCount(id: string): Promise<void> {
  await updateDoc(doc(db, "pages", id), { viewCount: increment(1) });
}

// ── Site Config (Menus & Footer) ─────────────────────────────────────────────

const SITE_CONFIG_DOC = "config";

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  headerMenu: [
    { id: "hm1", label: "Home",             url: "/",                 enabled: true, order: 0, openInNewTab: false },
    { id: "hm2", label: "Templates",        url: "/templates",        enabled: true, order: 1, openInNewTab: false },
    { id: "hm3", label: "E-invites",        url: "/e-invites",        enabled: true, order: 2, openInNewTab: false },
    { id: "hm4", label: "WhatsApp Invites", url: "/whatsapp-invites", enabled: true, order: 3, openInNewTab: false },
    { id: "hm5", label: "RSVP",             url: "/rsvp",             enabled: true, order: 4, openInNewTab: false },
    { id: "hm6", label: "Blog",             url: "/blog",             enabled: true, order: 5, openInNewTab: false },
  ],
  footerLinks: [
    { id: "fl1", label: "Privacy Policy",       url: "/privacy-policy",       enabled: true, order: 0, openInNewTab: false },
    { id: "fl2", label: "Terms & Conditions",   url: "/terms-and-conditions", enabled: true, order: 1, openInNewTab: false },
    { id: "fl3", label: "Refund Policy",        url: "/refund-policy",        enabled: true, order: 2, openInNewTab: false },
    { id: "fl4", label: "Cancellation Policy",  url: "/cancellation-policy",  enabled: true, order: 3, openInNewTab: false },
    { id: "fl5", label: "Contact Us",           url: "/contact-us",           enabled: true, order: 4, openInNewTab: false },
  ],
  socialLinks: [
    { platform: "Instagram", url: "https://instagram.com/wishmeinvites", enabled: true, icon: "instagram" },
    { platform: "Facebook",  url: "https://facebook.com/wishmeinvites",  enabled: true, icon: "facebook" },
    { platform: "WhatsApp",  url: "https://wa.me/919999999999",          enabled: true, icon: "whatsapp" },
    { platform: "YouTube",   url: "https://youtube.com/@wishmeinvites",  enabled: false, icon: "youtube" },
    { platform: "Pinterest", url: "https://pinterest.com/wishmeinvites", enabled: false, icon: "pinterest" },
  ],
};

/** Fetch site config (menus, footer, social). Falls back to defaults if not set. */
export async function getSiteConfig(): Promise<SiteConfig> {
  try {
    const snap = await getDoc(doc(db, "siteConfig", SITE_CONFIG_DOC));
    if (snap.exists()) {
      const data = snap.data() as SiteConfig;
      // Sanitize: remove menu items with empty labels or non-path URLs
      const clean = (items: MenuItem[]) =>
        (items ?? []).filter(
          m => m.label && m.label.trim().length > 0
            && m.url && (m.url.startsWith("/") || m.url.startsWith("http"))
        );
      
      const cleanSocial = (links: SocialLink[]) => {
        if (!links) return DEFAULT_SITE_CONFIG.socialLinks;
        const unique: SocialLink[] = [];
        const seen = new Set<string>();
        for (const link of links) {
          const key = link.platform.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            unique.push({
              ...link,
              platform: key === 'instagram' ? 'Instagram' :
                        key === 'facebook' ? 'Facebook' :
                        key === 'whatsapp' ? 'WhatsApp' :
                        key === 'youtube' ? 'YouTube' :
                        key === 'pinterest' ? 'Pinterest' :
                        key === 'twitter' ? 'Twitter' :
                        key === 'linkedin' ? 'LinkedIn' :
                        key === 'tiktok' ? 'TikTok' : link.platform
            });
          }
        }
        return unique;
      };

      return {
        ...DEFAULT_SITE_CONFIG,
        ...data,
        headerMenu: clean(data.headerMenu),
        footerLinks: clean(data.footerLinks),
        socialLinks: cleanSocial(data.socialLinks),
      };
    }
    return DEFAULT_SITE_CONFIG;
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

/** Save site config (menus, footer, social). */
export async function updateSiteConfig(config: SiteConfig): Promise<void> {
  try {
    await setDoc(doc(db, "siteConfig", SITE_CONFIG_DOC), config);
  } catch (e) {
    console.error("updateSiteConfig error:", e);
    throw new Error(
      e instanceof Error
        ? `Firestore write failed: ${e.message}`
        : "Unknown Firestore error"
    );
  }
}

// ========================================
// PURCHASES
// ========================================

import type { PurchaseRecord } from "./types";

export async function createPurchaseRecord(record: PurchaseRecord): Promise<string> {
  try {
    const docId = `${record.userId}_${record.templateId}`;
    const docRef = doc(db, "purchases", docId);
    await setDoc(docRef, {
      ...record,
      id: docId,
      paid: record.paymentStatus === "paid", // backwards compatibility
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error: any) {
    console.error("Error creating purchase record:", error);
    throw new Error(error.message || "Failed to create purchase record");
  }
}

export async function hasUserPurchasedTemplate(userId: string, templateId: string): Promise<boolean> {
  if (!userId || !templateId) return false;
  try {
    const q = fsQuery(
      collection(db, "purchases"),
      where("userId", "==", userId),
      where("templateId", "==", templateId),
      where("paymentStatus", "==", "paid")
    );
    const snap = await getDocs(q);
    return !snap.empty;
  } catch (error) {
    console.error("Error checking purchase status:", error);
    return false;
  }
}
