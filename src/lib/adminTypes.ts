/* ========================================
   WEDDINGCRAFT - ADMIN & ANALYTICS TYPES
   ======================================== */

import type { Timestamp } from "firebase/firestore";

// ── Template Status ──
export type TemplateStatus = "draft" | "published" | "hidden" | "archived";

// ── Element Category ──
export type ElementCategory =
  | "religious"
  | "floral"
  | "borders"
  | "frames"
  | "decor"
  | "abstract"
  | "festive"
  | "nature"
  | "backgrounds"
  | "other";

// ── Firestore Element Document ──
export interface FirestoreElement {
  id?: string;
  name: string;
  category: ElementCategory;
  imageBase64: string;   // compressed base64 PNG/JPG
  sortOrder: number;
  isVisible: boolean;
  isPremium?: boolean;
  createdAt: Timestamp | null;
}


// ── Firestore Template Document ──
export interface FirestoreTemplate {
  id?: string;
  propertyId?: string;
  name: string;
  category: string;         // slug reference to categories collection
  canvasJSON: string;       // full canvas JSON
  thumbnailBase64: string;  // compressed base64 preview
  canvasWidth: number;
  canvasHeight: number;
  status: TemplateStatus;
  isPremium: boolean;
  showBranding?: boolean;
  price: number;
  currency: string;
  tags: string[];
  usageCount: number;
  viewCount: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

// ── Firestore Category Document ──
export interface FirestoreCategory {
  id?: string;
  name: string;
  slug: string;
  icon: string;
  isVisible: boolean;
  sortOrder: number;
  createdAt: Timestamp | null;
}

// ── Analytics Event Types ──
export type AnalyticsEventType =
  | "template_view"
  | "template_edit"
  | "template_save"
  | "template_download"
  | "template_share"
  | "card_view"
  | "whatsapp_click"
  | "qr_generate"
  | "save_failed"
  | "url_generation_failed"
  | "template_load_failed"
  | "save_started"
  | "save_completed"
  | "campaign_open";

// ── Firestore Analytics Event ──
export interface AnalyticsEvent {
  eventType: AnalyticsEventType;
  templateId?: string;
  invitationId?: string;
  timestamp: Timestamp | null;
  deviceType: string;
  browser: string;
  userAgent: string;
  metadata?: Record<string, string | number | boolean>;
}

// ── Admin Activity Log ──
export type AdminAction =
  | "template_created"
  | "template_updated"
  | "template_deleted"
  | "template_published"
  | "template_hidden"
  | "template_archived"
  | "pricing_changed"
  | "category_added"
  | "category_deleted"
  | "category_updated";

export interface AdminLog {
  adminUid: string;
  action: AdminAction;
  targetId: string;
  targetName?: string;
  timestamp: Timestamp | null;
  details?: Record<string, string | number | boolean>;
}

// ── Dashboard Stats ──
export interface DashboardStats {
  totalTemplates: number;
  publishedTemplates: number;
  draftTemplates: number;
  premiumTemplates: number;
  totalInvitations: number;
  totalCardViews: number;
  totalWhatsappClicks: number;
  totalQrGenerations: number;
  todayInvitations: number;
  todayCardViews: number;
  todayWhatsappClicks: number;
}
