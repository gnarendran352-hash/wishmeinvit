/* ========================================
   WEDDINGCRAFT - TYPE DEFINITIONS
   ======================================== */

// Template types
export interface WeddingTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  thumbnail: string;
  tags: string[];
  canvasWidth: number;
  canvasHeight: number;
  canvasJSON: FabricCanvasJSON;
  createdAt: string;
  isPremium?: boolean;
  showBranding?: boolean;
  propertyId?: string;
  price?: number;
  currency?: string;
}

export type TemplateCategory =
  | "wedding"
  | "reception"
  | "engagement"
  | "christian"
  | "tamil"
  | "muslim"
  | "save-the-date"
  | "modern"
  | "traditional";

export const TEMPLATE_CATEGORIES: { value: TemplateCategory; label: string; icon: string }[] = [
  { value: "wedding", label: "Wedding", icon: "💍" },
  { value: "reception", label: "Reception", icon: "🥂" },
  { value: "engagement", label: "Engagement", icon: "💝" },
  { value: "christian", label: "Christian Wedding", icon: "✝️" },
  { value: "tamil", label: "Tamil Wedding", icon: "🪷" },
  { value: "muslim", label: "Muslim Wedding", icon: "🌙" },
  { value: "save-the-date", label: "Save The Date", icon: "📅" },
  { value: "modern", label: "Modern", icon: "✨" },
  { value: "traditional", label: "Traditional", icon: "🏛️" },
];

// Fabric.js canvas JSON format
export interface FabricCanvasJSON {
  version: string;
  objects: FabricObjectJSON[];
  background?: string;
  backgroundImage?: FabricImageJSON;
}

export interface FabricObjectJSON {
  type: string;
  name?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  opacity?: number;
  fill?: string | object;
  stroke?: string;
  strokeWidth?: number;
  selectable?: boolean;
  evented?: boolean;
  lockMovementX?: boolean;
  lockMovementY?: boolean;
  lockRotation?: boolean;
  lockScalingX?: boolean;
  lockScalingY?: boolean;
  hasControls?: boolean;
  // Text specific
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  textAlign?: string;
  underline?: boolean;
  linethrough?: boolean;
  charSpacing?: number;
  lineHeight?: number;
  shadow?: string | object;
  // Image specific
  src?: string;
  cropX?: number;
  cropY?: number;
  filters?: object[];
  [key: string]: unknown;
}

export interface FabricImageJSON extends FabricObjectJSON {
  src: string;
}

// Invitation types
export interface Invitation {
  id: string;
  templateId: string;
  canvasJSON: string; // Serialized Fabric.js canvas
  thumbnailDataUrl?: string;
  createdAt: string;
  updatedAt: string;
  metadata: InvitationMetadata;
}

export interface InvitationMetadata {
  brideName?: string;
  groomName?: string;
  weddingDate?: string;
  venue?: string;
  venueAddress?: string;
  mapsUrl?: string;
}

// Guest types
export interface Guest {
  id: string;
  name: string;
  phone: string;
  relationship?: string;
  status: "pending" | "sent" | "failed" | "delivered";
  sentAt?: string;
  error?: string;
}

// WhatsApp message template
export interface MessageTemplate {
  id: string;
  name: string;
  body: string;
}

export const DEFAULT_MESSAGE_TEMPLATE: MessageTemplate = {
  id: "default",
  name: "Default Wedding Invitation",
  body: `Dear {{GuestName}},

We are delighted to invite you to our wedding celebration.

🎊 View Invitation:
{{InvitationURL}}

With Love,
{{BrideName}} & {{GroomName}}`,
};

// Asset types
export interface AssetItem {
  id: string;
  name: string;
  category: string;
  subcategory?: string;
  type: "svg" | "image" | "gradient";
  content: string; // SVG string, URL, or gradient CSS
  thumbnail?: string;
  tags?: string[];
}

// Editor state
export interface EditorState {
  selectedObjectId: string | null;
  activePanel: SidebarPanel;
  zoom: number;
  showGrid: boolean;
  showGuides: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

export type SidebarPanel =
  | "templates"
  | "text"
  | "photos"
  | "uploads"
  | "frames"
  | "borders"
  | "elements"
  | "backgrounds"
  | "fonts"
  | "qrcode"
  | "shapes"
  | "icons"
  | "nameplates"
  | "layers"
  | null;

// QR Code types
export interface QRCodeConfig {
  url: string;
  size: number;
  fgColor: string;
  bgColor: string;
  margin: number;
}

// Export types
export type ExportFormat = "png" | "jpg" | "pdf";

export interface ExportOptions {
  format: ExportFormat;
  quality: number; // 0-1
  multiplier: number; // Resolution multiplier
  width?: number;
  height?: number;
}

// ========================================
// CMS PAGE MANAGEMENT TYPES
// ========================================

export type PageStatus = "draft" | "published" | "archived" | "deleted";
export type PageType   = "static" | "landing" | "legal" | "custom" | "system";

export type BlockType =
  | "heading" | "paragraph" | "image" | "button" | "divider"
  | "video" | "gallery" | "faq" | "icon-section" | "testimonials" | "html";

export interface PageBlock {
  id:      string;
  type:    BlockType;
  visible: boolean;
  order:   number;
  content: Record<string, unknown>;
}

export interface CmsPage {
  id:             string;
  title:          string;
  slug:           string;
  type:           PageType;
  isSystem?:      boolean;
  status:         PageStatus;
  blocks:         PageBlock[];
  seoTitle:       string;
  seoDescription: string;
  seoKeywords:    string;
  ogImage:        string;
  canonicalUrl:   string;
  robots:         string;
  viewCount:      number;
  createdAt:      import("firebase/firestore").Timestamp | null;
  updatedAt:      import("firebase/firestore").Timestamp | null;
  publishedAt:    import("firebase/firestore").Timestamp | null;
  deletedAt:      import("firebase/firestore").Timestamp | null;
}

export interface MenuItem {
  id:           string;
  label:        string;
  url:          string;
  enabled:      boolean;
  order:        number;
  openInNewTab: boolean;
}

export interface SocialLink {
  platform: string;
  url:      string;
  enabled:  boolean;
  icon:     string;
}

export interface SiteConfig {
  headerMenu:  MenuItem[];
  footerLinks: MenuItem[];
  socialLinks: SocialLink[];
}

// ========================================
// PURCHASE TYPES
// ========================================

export interface PurchaseRecord {
  id?: string;
  userId: string;
  templateId: string;
  invitationId?: string;
  paymentStatus: "paid" | "pending" | "failed";
  paymentMethod: "demo_cashfree" | "cashfree_test" | "cashfree_live";
  amount: number;
  orderId: string;
  transactionId: string;
  purchasedAt: string;
}

// ========================================
// BLOG TYPES
// ========================================

export type BlogStatus = "draft" | "published" | "archived";

export interface BlogArticle {
  id:             string;
  title:          string;
  slug:           string;
  excerpt:        string;
  content:        string;         // HTML content from rich editor
  coverImage:     string;
  category:       string;
  tags:           string[];
  status:         BlogStatus;
  isFeatured:     boolean;
  readTime:       string;         // e.g. "5 min read"
  // SEO
  seoTitle:       string;
  seoDescription: string;
  seoKeywords:    string;
  ogImage:        string;
  canonicalUrl:   string;
  // Schema
  schemaType:     string;         // "Article" | "BlogPosting"
  // Timestamps
  publishedAt:    import("firebase/firestore").Timestamp | null;
  createdAt:      import("firebase/firestore").Timestamp | null;
  updatedAt:      import("firebase/firestore").Timestamp | null;
}

