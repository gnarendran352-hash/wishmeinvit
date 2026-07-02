/* ========================================
   WEDDINGCRAFT - ADMIN FIRESTORE OPERATIONS
   NOW: Browser-safe wrappers calling API routes
   ======================================== */

import {
  getDashboardStats,
  getAdminLogs,
  getTopTemplates,
  getAllTemplatesAdmin,
  getTemplateByIdAdmin,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  setTemplateStatus,
  incrementTemplateUsage,
  incrementTemplateViews,
  trackEvent,
  writeAdminLog,
  getAllInvitationsAdmin,
  deleteInvitationAdmin,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllElementsAdmin,
  createElement,
  updateElement,
  deleteElement,
  getPublishedTemplates,
} from "@/lib/api";

export type {
  FirestoreTemplate, FirestoreCategory, AnalyticsEvent,
  AnalyticsEventType, AdminLog, AdminAction, DashboardStats,
  FirestoreElement, TemplateStatus
} from "./adminTypes";

export {
  getDashboardStats,
  getAdminLogs,
  getTopTemplates,
  getAllTemplatesAdmin,
  getTemplateByIdAdmin,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  setTemplateStatus,
  incrementTemplateUsage,
  incrementTemplateViews,
  trackEvent,
  writeAdminLog,
  getAllInvitationsAdmin,
  deleteInvitationAdmin,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllElementsAdmin,
  createElement,
  updateElement,
  deleteElement,
  getPublishedTemplates,
} from "@/lib/api";

export async function updateTemplatePricing(id: string, data: any) {
  return updateTemplate(id, data);
}

export async function importBuiltinTemplate(data: any) {
  return fetchJSON("/api/admin/templates/import", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export const getAllElements = getAllElementsAdmin;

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
