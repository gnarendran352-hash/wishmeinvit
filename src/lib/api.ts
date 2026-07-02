/* =============================================
   API CLIENT — Browser-safe wrappers around
   Next.js API routes. Replaces direct imports
   of server-side modules that use Prisma.
   ============================================= */

async function fetchJSON<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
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

/* ── Constants ── */

export const DEFAULT_SITE_CONFIG = {
  headerMenu: [],
  footerLinks: [],
  socialLinks: [],
  contactInfo: { email: "", phone: "", address: "" },
};

/* ── Payment ── */

export async function getPaymentSettings(): Promise<any> {
  return fetchJSON("/api/payment/settings");
}

export async function updatePaymentSettings(settings: any): Promise<any> {
  return fetchJSON("/api/payment/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export function generateDemoTransactionId(): string {
  return `DEMO_TXN_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}

export function generateDemoOrderId(): string {
  return `DEMO_ORD_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}

/* ── Admin Analytics ── */

export async function getDashboardStats(): Promise<any> {
  const data = await fetchJSON<any>("/api/admin/analytics");
  return data.stats ?? data;
}

export async function trackEvent(eventType: string, options?: { templateId?: string; invitationId?: string; metadata?: Record<string, any> }): Promise<any> {
  return fetchJSON("/api/admin/events", {
    method: "POST",
    body: JSON.stringify({ eventType, ...options }),
  });
}

export async function getAdminLogs(limit = 20): Promise<any[]> {
  const url = new URL("/api/admin/analytics", window.location.origin);
  url.searchParams.set("logs", String(limit));
  const data = await fetchJSON<any>(url.toString());
  return Array.isArray(data?.logs) ? data.logs : [];
}

export async function getTopTemplates(limit = 10): Promise<any[]> {
  const url = new URL("/api/admin/analytics", window.location.origin);
  url.searchParams.set("top", String(limit));
  const data = await fetchJSON<any>(url.toString());
  return Array.isArray(data?.topTemplates) ? data.topTemplates : [];
}

export async function getAllAnalyticsEvents(limit?: number): Promise<any> {
  const url = limit ? `/api/admin/analytics?events=true&limit=${limit}` : "/api/admin/analytics?events=true";
  return fetchJSON(url);
}

export async function writeAdminLog(data: any): Promise<any> {
  return fetchJSON("/api/admin/logs", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/* ── Admin Templates ── */

export async function getAllTemplatesAdmin(status?: string, category?: string): Promise<any> {
  const url = new URL("/api/admin/templates", window.location.origin);
  if (status) url.searchParams.set("status", status);
  if (category) url.searchParams.set("category", category);
  return fetchJSON(url.toString());
}

export async function getTemplateByIdAdmin(id: string): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}`);
}

export async function createTemplate(data: any): Promise<any> {
  return fetchJSON("/api/admin/templates", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTemplate(id: string, data: any): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTemplate(id: string): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}`, {
    method: "DELETE",
  });
}

export async function setTemplateStatus(id: string, status: string): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

export async function incrementTemplateUsage(id: string): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}/usage`, {
    method: "POST",
  });
}

export async function incrementTemplateViews(id: string): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}/views`, {
    method: "POST",
  });
}

export async function importBuiltinTemplate(data: any, uid?: string): Promise<any> {
  return fetchJSON("/api/admin/templates/import", {
    method: "POST",
    body: JSON.stringify({ ...data, uid }),
  });
}

export async function updateTemplateFromEditor(id: string, data: any): Promise<any> {
  return fetchJSON(`/api/admin/templates/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function uploadTemplateZip(data: any): Promise<any> {
  return fetchJSON("/api/admin/templates/upload", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTemplatePricing(id: string, data: any): Promise<any> {
  return updateTemplate(id, data);
}

/* ── Admin Categories ── */

export async function getAllCategories(): Promise<any> {
  return fetchJSON("/api/admin/categories");
}

export async function createCategory(data: any): Promise<any> {
  return fetchJSON("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCategory(data: any): Promise<any> {
  return fetchJSON("/api/admin/categories", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(id: string): Promise<any> {
  return fetchJSON(`/api/admin/categories?id=${id}`, {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

/* ── Admin Elements ── */

export async function getAllElementsAdmin(): Promise<any> {
  return fetchJSON("/api/admin/elements");
}

export async function createElement(data: any): Promise<any> {
  return fetchJSON("/api/admin/elements", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateElement(id: string, data: any): Promise<any> {
  return fetchJSON(`/api/admin/elements/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteElement(id: string): Promise<any> {
  return fetchJSON(`/api/admin/elements/${id}`, {
    method: "DELETE",
  });
}

/* ── Public Templates ── */

export async function getPublishedTemplates(): Promise<any> {
  return fetchJSON("/api/templates");
}

/* ── CMS ── */

export async function getCmsPageBySlug(slug: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/slug/${encodeURIComponent(slug)}`);
}

export async function getBlogBySlug(slug: string): Promise<any> {
  return fetchJSON(`/api/cms/blogs/slug/${encodeURIComponent(slug)}`);
}

export async function getAllBlogs(): Promise<any> {
  return fetchJSON("/api/cms/blogs");
}

export async function getSiteConfig(): Promise<any> {
  return fetchJSON("/api/cms/site-config");
}

export async function getHomepageSettings(): Promise<any> {
  return fetchJSON("/api/cms/homepage-settings");
}

export async function updateHomepageSettings(settings: any): Promise<any> {
  return fetchJSON("/api/cms/homepage-settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function getSystemSettings(): Promise<any> {
  return fetchJSON("/api/admin/system-settings");
}

export async function updateSystemSettings(settings: any): Promise<any> {
  return fetchJSON("/api/admin/system-settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function getFeatureToggles(): Promise<any> {
  return fetchJSON("/api/admin/feature-toggles");
}

export async function updateFeatureToggles(toggles: any): Promise<any> {
  return fetchJSON("/api/admin/feature-toggles", {
    method: "PUT",
    body: JSON.stringify(toggles),
  });
}

export async function getCmsPageById(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}`);
}

export async function getAllCmsPages(): Promise<any> {
  return fetchJSON("/api/cms/pages");
}

export const getAllPages = getAllCmsPages;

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

export async function getRevisions(pageId: string): Promise<any[]> {
  return fetchJSON(`/api/cms/pages/${pageId}/revisions`);
}

export async function createCmsPage(data: any): Promise<any> {
  return fetchJSON("/api/cms/pages", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCmsPage(id: string, data: any): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function softDeleteCmsPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/soft-delete`, {
    method: "POST",
  });
}

export async function restoreCmsPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/restore`, {
    method: "POST",
  });
}

export async function permanentlyDeleteCmsPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}`, {
    method: "DELETE",
  });
}

export async function publishCmsPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/publish`, {
    method: "POST",
  });
}

export async function unpublishCmsPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/unpublish`, {
    method: "POST",
  });
}

export async function incrementPageViewCount(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/view`, {
    method: "POST",
  });
}

export async function updateSiteConfig(config: any): Promise<any> {
  return fetchJSON("/api/cms/site-config", {
    method: "PUT",
    body: JSON.stringify(config),
  });
}

/* ── Pages ── */

export async function createPage(data: any): Promise<any> {
  return fetchJSON("/api/cms/pages", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function deletePage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}`, {
    method: "DELETE",
  });
}

export async function publishPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/publish`, {
    method: "POST",
  });
}

export async function unpublishPage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/unpublish`, {
    method: "POST",
  });
}

export async function duplicatePage(id: string): Promise<any> {
  return fetchJSON(`/api/cms/pages/${id}/duplicate`, {
    method: "POST",
  });
}

export async function seedDefaultPages(): Promise<any> {
  return fetchJSON("/api/cms/pages/seed", {
    method: "POST",
  });
}

export async function getPageBySlug(slug: string): Promise<any> {
  return getCmsPageBySlug(slug);
}

/* ── Blog ── */

export async function createBlog(data: any): Promise<any> {
  return fetchJSON("/api/cms/blogs", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateBlog(id: string, data: any): Promise<any> {
  return fetchJSON(`/api/cms/blogs/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteBlog(id: string): Promise<any> {
  return fetchJSON(`/api/cms/blogs/${id}`, {
    method: "DELETE",
  });
}

export async function getBlogById(id: string): Promise<any> {
  return fetchJSON(`/api/cms/blogs/${id}`);
}

/* ── Invitations ── */

export async function getInvitationFromFirebase(id: string): Promise<any> {
  return fetchJSON(`/api/invitations/${id}`);
}

export async function saveInvitationToFirebase(
  templateId: string,
  canvasJsonRaw: string,
  metadata: any,
  previewDataUrl: string,
  canvasWidth: number = 432,
  canvasHeight: number = 768,
  watermarked = false,
  isPremium = false,
): Promise<any> {
  return fetchJSON("/api/invitations", {
    method: "POST",
    body: JSON.stringify({
      templateId,
      canvasJson: canvasJsonRaw,
      metadata,
      previewDataUrl,
      canvasWidth,
      canvasHeight,
      watermarked,
      isPremium,
    }),
  });
}

export async function createInvitation(data: any): Promise<any> {
  const {
    templateId,
    canvasJson,
    metadata,
    previewDataUrl,
    canvasWidth = 432,
    canvasHeight = 768,
    watermarked = false,
    isPremium = false,
  } = data || {};

  return saveInvitationToFirebase(
    templateId,
    canvasJson,
    metadata,
    previewDataUrl,
    canvasWidth,
    canvasHeight,
    watermarked,
    isPremium,
  );
}

/* ── Admin Invitations ── */

export async function getAllInvitationsAdmin(): Promise<any> {
  return fetchJSON("/api/admin/invitations");
}

export async function deleteInvitationAdmin(id: string): Promise<any> {
  return fetchJSON(`/api/admin/invitations/${id}`, {
    method: "DELETE",
  });
}

/* ── Transactions ── */

export async function getAllPurchasesAdmin(): Promise<any> {
  return fetchJSON("/api/admin/transactions");
}

/* ── Purchases ── */

export async function hasUserPurchasedTemplate(userId: string, templateId: string): Promise<any> {
  const res = await fetch(`/api/purchases/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, templateId }),
  });
  if (!res.ok) return false;
  const data = await res.json();
  return data.purchased === true;
}

export async function createPurchaseRecord(data: { userId: string; orderId: string; templateId: string }): Promise<any> {
  return fetchJSON("/api/purchases", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/* ── Re-exported Types ── */

export function compressImage(dataUrl: string, _maxPx = 600, _quality = 0.65): string {
  return dataUrl;
}

export type { PaymentSettings, PaymentProviderType } from "./paymentService";
export type { BlogArticle, CmsPageRevision, CmsBlock, CmsBlockType, FeatureToggles, HomepageSettings, CmsPage, CmsPageType, CmsPageStatus, SystemSettings } from "./cmsService";
export type { FirestoreTemplate } from "./adminTypes";
