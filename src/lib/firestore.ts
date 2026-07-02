/* ========================================
   FIRESTORE COMPATIBILITY LAYER
   NOW: Re-exports from browser-safe API client
   ======================================== */

import {
  getInvitationFromFirebase,
  createInvitation,
  getCmsPageBySlug,
  getCmsPageById,
  getAllCmsPages,
  createCmsPage,
  updateCmsPage,
  softDeleteCmsPage,
  restoreCmsPage,
  permanentlyDeleteCmsPage,
  publishCmsPage,
  unpublishCmsPage,
  incrementPageViewCount,
  getSiteConfig,
  updateSiteConfig,
  createPurchaseRecord,
  hasUserPurchasedTemplate,
} from "@/lib/api";

import type {
  InvitationMetadata,
  MenuItem,
  SocialLink,
  CmsPage,
  PageStatus,
  SiteConfig,
  PurchaseRecord,
} from "./types";

export interface SaveResult {
  success: boolean;
  invitationId: string;
  publicUrl: string;
  error?: string;
}

export interface FirestoreInvitation {
  templateId: string;
  canvasJson: string;
  canvasWidth: number;
  canvasHeight: number;
  previewData: string;
  metadata: InvitationMetadata;
  invitationUrl: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  watermarked?: boolean;
  isPremium?: boolean;
}

export type { CmsPage, PageStatus, SiteConfig, PurchaseRecord, InvitationMetadata, MenuItem, SocialLink } from "./types";

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  headerMenu: [],
  footerLinks: [],
  socialLinks: [],
  contactInfo: { email: "", phone: "", address: "" },
};

export function compressImage(dataUrl: string, _maxPx = 600, _quality = 0.65): string {
  return dataUrl;
}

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
  const result = await createInvitation({
    templateId,
    canvasJson: canvasJsonRaw,
    metadata,
    previewDataUrl,
    canvasWidth,
    canvasHeight,
    watermarked,
    isPremium,
  });
  return result as SaveResult;
}

export {
  getInvitationFromFirebase,
  createInvitation,
  getCmsPageBySlug,
  getCmsPageById,
  getAllCmsPages,
  createCmsPage,
  updateCmsPage,
  softDeleteCmsPage,
  restoreCmsPage,
  permanentlyDeleteCmsPage,
  publishCmsPage,
  unpublishCmsPage,
  incrementPageViewCount,
  getSiteConfig,
  updateSiteConfig,
  createPurchaseRecord,
  hasUserPurchasedTemplate,
};
