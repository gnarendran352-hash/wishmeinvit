/* ========================================
   WEDDINGCRAFT - CMS SERVICE
   NOW: Browser-safe wrappers calling API routes
   ======================================== */

import {
  getFeatureToggles,
  updateFeatureToggles,
  getSystemSettings,
  updateSystemSettings,
  getHomepageSettings,
  updateHomepageSettings,
  getCmsPageBySlug,
  getCmsPageById,
  getAllBlogs,
  getBlogBySlug,
  getSiteConfig,
  getAllPages,
  createPage,
  createBlog,
} from "@/lib/api";

async function fetchJSON(input: RequestInfo, init?: RequestInit): Promise<any> {
  const res = await fetch(input, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

// --- Feature Toggles ---
export interface FeatureToggles {
  maintenanceMode: boolean;
  watermark: boolean;
  premiumDownloads: boolean;
  userRegistration: boolean;
  googleLogin: boolean;
  emailVerification: boolean;
  newsletter: boolean;
  blog: boolean;
  reviews: boolean;
  analytics: boolean;
  referralSystem: boolean;
}

const defaultFeatureToggles: FeatureToggles = {
  maintenanceMode: false,
  watermark: true,
  premiumDownloads: true,
  userRegistration: true,
  googleLogin: true,
  emailVerification: false,
  newsletter: false,
  blog: true,
  reviews: true,
  analytics: true,
  referralSystem: false,
};

export { getFeatureToggles, updateFeatureToggles };

// --- System Settings ---
export interface SystemSettings {
  websiteName: string;
  websiteUrl: string;
  contactEmail: string;
  supportPhone: string;
  address: string;
  timeZone: string;
  currency: string;
  language: string;
  defaultTheme: "light" | "dark" | "system";
  maintenanceBanner: string;
}

const defaultSystemSettings: SystemSettings = {
  websiteName: "Wish Me Invites",
  websiteUrl: "https://wishmeinvites.com",
  contactEmail: "support@wishmeinvites.com",
  supportPhone: "",
  address: "",
  timeZone: "UTC",
  currency: "INR",
  language: "en",
  defaultTheme: "light",
  maintenanceBanner: "We are currently undergoing maintenance. Check back soon!",
};

export { getSystemSettings, updateSystemSettings };

// --- Homepage Settings ---
export type HomepageSettings = {
  heroHeading?: string;
  heroSubheading?: string;
  heroButtonText?: string;
  heroButtonUrl?: string;
  promoBannerEnabled?: boolean;
  promoBannerText?: string;
  categoriesSectionTitle?: string;
  categoriesSectionSubtitle?: string;
  recentSectionEnabled?: boolean;
  recentSectionTitle?: string;
  trendingSectionEnabled?: boolean;
  trendingSectionTitle?: string;
  trendingSectionOrder?: number;
  trendingSectionLimit?: number;
  trendingTemplates?: string[];
  categoryTemplates?: Record<string, string>;
  tamilSectionEnabled?: boolean;
  tamilSectionHeading?: string;
  tamilSectionSubheading?: string;
  tamilSectionDescription?: string;
  tamilSectionOrder?: number;
  tamilSectionLimit?: number;
  tamilTemplates?: string[];
  whatsappSectionEnabled?: boolean;
  whatsappSectionTitle?: string;
  whatsappSectionOrder?: number;
  whatsappSectionLimit?: number;
  whatsappTemplates?: string[];
  weddingWebsiteSectionEnabled?: boolean;
  weddingWebsiteSectionTitle?: string;
  weddingWebsiteSectionOrder?: number;
  weddingWebsiteSectionLimit?: number;
  weddingWebsiteTemplates?: string[];
  testimonialsSectionEnabled?: boolean;
  testimonialsSectionTitle?: string;
  testimonialsSectionOrder?: number;
  testimonialsSectionLimit?: number;
  testimonialsTemplates?: string[];
  newsletterHeading?: string;
  newsletterDescription?: string;
  newsletterButtonText?: string;
  popularTemplates?: string[];
};

export { getHomepageSettings, updateHomepageSettings };

// --- CMS Pages ---
export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  internalName?: string;
  metaTitle?: string;
  metaDescription?: string;
  blocks?: any[];
  schemaType?: string;
  seoSchema?: string;
  isProtected?: boolean;
  pageType?: string;
  shortDescription?: string;
  description?: string;
  featuredImage?: string;
  bannerImage?: string;
  thumbnail?: string;
  breadcrumbTitle?: string;
  navigationLabel?: string;
  pageOrder?: number;
  focusKeyword?: string;
  keywords?: string;
  secondaryKeywords?: string;
  canonicalUrl?: string;
  robots?: string;
  language?: string;
  region?: string;
  sitemapPriority?: string;
  sitemapFrequency?: string;
  xmlSitemapEnabled?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  author?: string;
  approver?: string;
  deviceRestriction?: string;
  gaId?: string;
  gtmId?: string;
  fbPixelId?: string;
  customCss?: string;
  customJs?: string;
  passwordProtected?: boolean;
  pagePassword?: string;
  systemRoute?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  showInSitemap?: boolean;
  indexing?: boolean;
  requireLogin?: boolean;
  showInMenu?: boolean;
  showInSearch?: boolean;
}

export type CmsPageStatus = "draft" | "published" | "archived";
export type CmsPageType = "custom" | "homepage" | "about" | "contact" | "blog" | "system";

export interface CmsPageRevision {
  id: string;
  note?: string;
  editorName?: string;
  savedAt?: Date | { toDate(): Date };
  content?: string;
  blocks?: any[];
}

export type CmsBlockType = "hero" | "features" | "faq" | "rich-text" | "dynamic-trending" | "dynamic-categories";

export interface CmsBlock {
  id: string;
  type: CmsBlockType;
  order: number;
  visibility: "all" | "desktop" | "mobile";
  settings?: Record<string, any>;
  content?: string;
  items?: any[];
}

export {
  getCmsPageBySlug,
  getAllPages,
  createPage,
} from "@/lib/api";

// Add missing CMS functions that client components expect
export async function getPageBySlug(slug: string) {
  return getCmsPageBySlug(slug);
}

export async function getPageById(id: string) {
  return getCmsPageById(id);
}

export async function updatePage(id: string, data: any) {
  return fetchJSON(`/api/cms/pages/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function saveRevision(pageId: string, content: string, blocks: any[], editorName: string, note: string) {
  return fetchJSON(`/api/cms/pages/${pageId}/revisions`, {
    method: "POST",
    body: JSON.stringify({ content, blocks, editorName, note }),
  });
}

export async function getRevisions(pageId: string) {
  return fetchJSON(`/api/cms/pages/${pageId}/revisions`);
}

export async function deletePage(id: string) {
  return fetchJSON(`/api/cms/pages/${id}`, { method: "DELETE" });
}

export async function publishPage(id: string) {
  return fetchJSON(`/api/cms/pages/${id}/publish`, { method: "POST" });
}

export async function unpublishPage(id: string) {
  return fetchJSON(`/api/cms/pages/${id}/unpublish`, { method: "POST" });
}

export async function duplicatePage(id: string) {
  return fetchJSON(`/api/cms/pages/${id}/duplicate`, { method: "POST" });
}

export async function seedDefaultPages() {
  return fetchJSON("/api/cms/pages/seed", { method: "POST" });
}

// --- Blog ---
export interface BlogArticle {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featuredImage?: string;
  author?: string;
  category?: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  metaTitle?: string;
  metaDescription?: string;
  seoSchema?: string;
  tags?: string[];
  readingTime?: string;
  isFeatured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogImage?: string;
  canonicalUrl?: string;
  robots?: string;
  schemaType?: string;
}

export { getAllBlogs, getBlogBySlug, createBlog } from "@/lib/api";

export async function updateBlog(id: string, data: Partial<BlogArticle>) {
  return fetchJSON(`/api/cms/blogs/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteBlog(id: string) {
  return fetchJSON(`/api/cms/blogs/${id}`, { method: "DELETE" });
}
