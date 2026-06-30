/* ========================================
   WEDDINGCRAFT - ADMIN FIRESTORE OPERATIONS
   All Firestore CRUD for admin dashboard
   ======================================== */

import {
  collection, doc, getDoc, getDocs, setDoc, addDoc,
  updateDoc, deleteDoc, query, where, orderBy, limit,
  serverTimestamp, increment, Timestamp, runTransaction,
} from "firebase/firestore";

import { db } from "./firebase";
import type {
  FirestoreTemplate, FirestoreCategory, AnalyticsEvent,
  AnalyticsEventType, AdminLog, AdminAction, DashboardStats,
  FirestoreElement,
} from "./adminTypes";

/** Increment usageCount on a template doc — called after every invitation save */
export async function incrementTemplateUsage(templateId: string): Promise<void> {
  try {
    // Only increment if this looks like a Firestore doc ID (not a hardcoded slug)
    if (!templateId || templateId.includes("-")) return; // slug IDs have hyphens
    await updateDoc(doc(db, "templates", templateId), {
      usageCount: increment(1),
    });
  } catch {
    // Silently ignore — template may be hardcoded and not in Firestore
  }
}

/** Increment viewCount on a template doc */
export async function incrementTemplateViews(templateId: string): Promise<void> {
  try {
    if (!templateId || templateId.includes("-")) return;
    await updateDoc(doc(db, "templates", templateId), {
      viewCount: increment(1),
    });
  } catch { /* silent */ }
}


/* ────────────────────────────────────────────
   DEVICE DETECTION
──────────────────────────────────────────── */
function getDeviceType(): string {
  if (typeof window === "undefined") return "server";
  const ua = navigator.userAgent;
  if (/Mobi|Android/i.test(ua)) return "mobile";
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  return "desktop";
}

function getBrowser(): string {
  if (typeof window === "undefined") return "unknown";
  const ua = navigator.userAgent;
  if (/Chrome/i.test(ua) && !/Edge/i.test(ua)) return "Chrome";
  if (/Firefox/i.test(ua)) return "Firefox";
  if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return "Safari";
  if (/Edge/i.test(ua)) return "Edge";
  return "Other";
}

/* ════════════════════════════════════════════
   ANALYTICS TRACKING
   Called from public pages — no auth required
════════════════════════════════════════════ */
export async function trackEvent(
  eventType: AnalyticsEventType,
  options: {
    templateId?: string;
    invitationId?: string;
    metadata?: Record<string, string | number | boolean>;
  } = {}
): Promise<void> {
  try {
    // Strip undefined — Firestore rejects documents with undefined values
    const event: Record<string, unknown> = {
      eventType,
      timestamp:  serverTimestamp(),
      deviceType: getDeviceType(),
      browser:    getBrowser(),
      userAgent:  typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 200) : "",
    };
    if (options.templateId)  event.templateId  = options.templateId;
    if (options.invitationId) event.invitationId = options.invitationId;
    if (options.metadata)    event.metadata    = options.metadata;

    await addDoc(collection(db, "analytics"), event);
  } catch (err) {
    console.warn("[WeddingCraft analytics] trackEvent failed:", err);
  }
}

/* ════════════════════════════════════════════
   ADMIN LOGS
════════════════════════════════════════════ */
export async function writeAdminLog(
  adminUid: string,
  action: AdminAction,
  targetId: string,
  targetName?: string,
  details?: Record<string, string | number | boolean>
): Promise<void> {
  // Strip undefined — Firestore rejects documents containing undefined values
  const log: Record<string, unknown> = {
    adminUid, action, targetId,
    timestamp: serverTimestamp(),
  };
  if (targetName !== undefined) log.targetName = targetName;
  if (details     !== undefined) log.details    = details;
  await addDoc(collection(db, "adminLogs"), log);
}

/* ════════════════════════════════════════════
   TEMPLATES
════════════════════════════════════════════ */
export async function getAllTemplatesAdmin(): Promise<FirestoreTemplate[]> {
  // No orderBy — avoids composite index requirement; sort in JS
  const snap = await getDocs(collection(db, "templates"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as FirestoreTemplate))
    .sort((a, b) => {
      const at = (a.createdAt as any)?.seconds ?? 0;
      const bt = (b.createdAt as any)?.seconds ?? 0;
      return bt - at;
    });
}

export async function getPublishedTemplates(): Promise<FirestoreTemplate[]> {
  // Single-field where only — no composite index needed
  const snap = await getDocs(
    query(collection(db, "templates"), where("status", "==", "published"))
  );
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as FirestoreTemplate))
    .sort((a, b) => {
      const at = (a.createdAt as any)?.seconds ?? 0;
      const bt = (b.createdAt as any)?.seconds ?? 0;
      return bt - at;
    });
}

export async function createTemplate(
  data: Omit<FirestoreTemplate, "createdAt" | "updatedAt" | "usageCount" | "viewCount">,
  adminUid: string
): Promise<{ id: string, propertyId: string }> {
  const ref = doc(collection(db, "templates"));
  
  // Generate property ID if missing
  let propertyId = data.propertyId;
  if (!propertyId) {
    const { generatePropertyId } = await import("./propertyIdService");
    propertyId = await generatePropertyId(data.category);
  }

  const tpl: FirestoreTemplate = {
    ...data,
    propertyId,
    usageCount: 0,
    viewCount:  0,
    createdAt:  serverTimestamp() as Timestamp,
    updatedAt:  serverTimestamp() as Timestamp,
  };
  await setDoc(ref, tpl);
  // Log fire-and-forget — never block template creation
  writeAdminLog(adminUid, "template_created", ref.id, data.name).catch(() => {});
  return { id: ref.id, propertyId };
}

/**
 * Import a built-in template using its SLUG as the Firestore document ID.
 * This preserves /editor/{slug} links after import.
 */
export async function importBuiltinTemplate(
  slugId: string,
  data: Omit<FirestoreTemplate, "id" | "createdAt" | "updatedAt" | "usageCount" | "viewCount">,
  adminUid: string
): Promise<void> {
  const ref = doc(db, "templates", slugId);
  const tpl: FirestoreTemplate = {
    ...data,
    id: slugId,
    usageCount: 0,
    viewCount:  0,
    createdAt:  serverTimestamp() as Timestamp,
    updatedAt:  serverTimestamp() as Timestamp,
  };
  // setDoc with merge:false overwrites or creates — idempotent re-import
  await setDoc(ref, tpl);
  writeAdminLog(adminUid, "template_created", slugId, data.name).catch(() => {});
}

export async function updateTemplate(
  templateId: string,
  data: Partial<FirestoreTemplate>,
  adminUid: string
): Promise<void> {
  const existingSnap = await getDoc(doc(db, "templates", templateId));
  const existingData = existingSnap.exists() ? existingSnap.data() : {};
  
  let propertyId = data.propertyId || existingData.propertyId;
  
  if (!propertyId && (data.category || existingData.category)) {
    const { generatePropertyId } = await import("./propertyIdService");
    propertyId = await generatePropertyId(data.category || existingData.category);
    data.propertyId = propertyId;
  }

  await updateDoc(doc(db, "templates", templateId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
  writeAdminLog(adminUid, "template_updated", templateId, data.name).catch(() => {});
}

export async function setTemplateStatus(
  templateId: string,
  status: FirestoreTemplate["status"],
  adminUid: string,
  templateName?: string
): Promise<void> {
  await updateDoc(doc(db, "templates", templateId), {
    status, updatedAt: serverTimestamp(),
  });
  const actionMap = {
    published: "template_published",
    hidden:    "template_hidden",
    archived:  "template_archived",
    draft:     "template_updated",
  } as const;
  writeAdminLog(adminUid, actionMap[status] as AdminAction, templateId, templateName).catch(() => {});
}

export async function deleteTemplate(
  templateId: string,
  adminUid: string,
  templateName?: string
): Promise<void> {
  // First, get the template to find its category before deleting
  const docSnap = await getDocs(query(collection(db, "templates")));
  const templateDoc = docSnap.docs.find(d => d.id === templateId);
  const category = templateDoc ? templateDoc.data().category : undefined;

  // Delete first — this is the critical operation
  await deleteDoc(doc(db, "templates", templateId));
  // Log fire-and-forget — never let a log failure block the delete
  writeAdminLog(adminUid, "template_deleted", templateId, templateName).catch(() => {});

  // Trigger property ID reindexing for Firebase templates
  if (category) {
    // Import dynamically to avoid circular dependencies if any
    import("./propertyIdService").then(({ reindexFirebasePropertyIds }) => {
      reindexFirebasePropertyIds(category).catch(console.error);
    });
  }
}

export async function updateTemplatePricing(
  templateId: string,
  isPremium: boolean,
  showBranding: boolean,
  price: number,
  currency: string,
  adminUid: string
): Promise<void> {
  await updateDoc(doc(db, "templates", templateId), {
    isPremium, showBranding, price, currency, updatedAt: serverTimestamp(),
  });
  writeAdminLog(adminUid, "pricing_changed", templateId, undefined, { isPremium, showBranding, price, currency }).catch(() => {});
}

/* ════════════════════════════════════════════
   CATEGORIES
════════════════════════════════════════════ */
export async function getAllCategories(): Promise<FirestoreCategory[]> {
  // Simple collection fetch — sort in JS to avoid Firestore index requirement
  const snap = await getDocs(collection(db, "categories"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as FirestoreCategory))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export async function createCategory(
  data: Omit<FirestoreCategory, "createdAt">,
  adminUid: string
): Promise<string> {
  const ref = doc(collection(db, "categories"));
  await setDoc(ref, { ...data, createdAt: serverTimestamp() });
  await writeAdminLog(adminUid, "category_added", ref.id, data.name);
  return ref.id;
}

export async function updateCategory(
  categoryId: string,
  data: Partial<FirestoreCategory>,
  adminUid: string
): Promise<void> {
  await updateDoc(doc(db, "categories", categoryId), data);
  await writeAdminLog(adminUid, "category_updated", categoryId, data.name);
}

export async function deleteCategory(
  categoryId: string,
  name: string,
  adminUid: string
): Promise<void> {
  await deleteDoc(doc(db, "categories", categoryId));
  await writeAdminLog(adminUid, "category_deleted", categoryId, name);
}

/* ════════════════════════════════════════════
   DASHBOARD STATS
════════════════════════════════════════════ */
export async function getDashboardStats(): Promise<DashboardStats> {
  // Use only simple single-field queries — no composite indexes required
  const [allTemplates, allInvitations, allAnalytics] = await Promise.all([
    getDocs(collection(db, "templates")),
    getDocs(collection(db, "invitations")),
    getDocs(collection(db, "analytics")),
  ]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();

  const templates  = allTemplates.docs.map(d => d.data());
  const analytics  = allAnalytics.docs.map(d => d.data());
  const invitations = allInvitations.docs.map(d => d.data());

  const tsToMs = (ts: any) => ts?.seconds ? ts.seconds * 1000 : 0;

  const countEvt   = (type: string) => analytics.filter(e => e.eventType === type).length;
  const countEvtToday = (type: string) => analytics.filter(e =>
    e.eventType === type && tsToMs(e.timestamp) >= todayMs).length;

  return {
    totalTemplates:      templates.length,
    publishedTemplates:  templates.filter(t => t.status === "published").length,
    draftTemplates:      templates.filter(t => t.status === "draft").length,
    premiumTemplates:    templates.filter(t => t.isPremium === true).length,
    totalInvitations:    invitations.length,
    totalCardViews:      countEvt("card_view"),
    totalWhatsappClicks: countEvt("whatsapp_click"),
    totalQrGenerations:  countEvt("qr_generate"),
    todayInvitations:    invitations.filter(i => tsToMs(i.createdAt) >= todayMs).length,
    todayCardViews:      countEvtToday("card_view"),
    todayWhatsappClicks: countEvtToday("whatsapp_click"),
  };
}

/* ════════════════════════════════════════════
   ANALYTICS EVENTS (for charts)
════════════════════════════════════════════ */
export async function getRecentEvents(
  eventType: AnalyticsEventType,
  limitCount = 200
): Promise<AnalyticsEvent[]> {
  // No orderBy with where — avoids composite index. Sort in JS.
  const snap = await getDocs(
    query(
      collection(db, "analytics"),
      where("eventType", "==", eventType),
      limit(limitCount)
    )
  );
  return snap.docs
    .map(d => d.data() as AnalyticsEvent)
    .sort((a, b) => {
      const at = (a.timestamp as any)?.seconds ?? 0;
      const bt = (b.timestamp as any)?.seconds ?? 0;
      return bt - at;
    });
}

/** Fetch ALL analytics in one call — used by analytics page for efficiency */
export async function getAllAnalyticsEvents(limitCount = 500): Promise<AnalyticsEvent[]> {
  const snap = await getDocs(
    query(collection(db, "analytics"), limit(limitCount))
  );
  return snap.docs
    .map(d => d.data() as AnalyticsEvent)
    .sort((a, b) => {
      const at = (a.timestamp as any)?.seconds ?? 0;
      const bt = (b.timestamp as any)?.seconds ?? 0;
      return bt - at;
    });
}

export async function getAdminLogs(limitCount = 50): Promise<(AdminLog & { id: string })[]> {
  // Single orderBy only — no composite index needed
  const snap = await getDocs(
    query(collection(db, "adminLogs"), orderBy("timestamp", "desc"), limit(limitCount))
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminLog & { id: string }));
}

export async function getTopTemplates(limitCount = 10): Promise<{ id: string; name: string; usageCount: number; viewCount: number }[]> {
  // No orderBy — sort in JS to avoid index requirement
  const snap = await getDocs(collection(db, "templates"));
  return snap.docs
    .map(d => ({
      id:         d.id,
      name:       d.data().name as string ?? "",
      usageCount: (d.data().usageCount as number) ?? 0,
      viewCount:  (d.data().viewCount as number) ?? 0,
    }))
    .sort((a, b) => b.usageCount - a.usageCount)
    .slice(0, limitCount);
}

/* ════════════════════════════════════════════
   CUSTOM ELEMENTS
   Admin-uploaded images (Ganesh, floral, etc.)
════════════════════════════════════════════ */

/** Fetch all VISIBLE elements — used by editor */
export async function getAllElements(): Promise<FirestoreElement[]> {
  // Avoid composite index: fetch all then filter + sort in JS
  const snap = await getDocs(collection(db, "elements"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as FirestoreElement))
    .filter(e => e.isVisible !== false)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/** Fetch ALL elements (visible + hidden) — admin only */
export async function getAllElementsAdmin(): Promise<FirestoreElement[]> {
  // Sort in JS to avoid Firestore single-field index requirement
  const snap = await getDocs(collection(db, "elements"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as FirestoreElement))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/** Create a new element */
export async function createElement(
  data: Omit<FirestoreElement, "id" | "createdAt">,
  adminUid: string
): Promise<string> {
  const ref = doc(collection(db, "elements"));
  await setDoc(ref, { ...data, createdAt: serverTimestamp() });
  // Fire-and-forget — log failure must never block element creation
  writeAdminLog(adminUid, "template_created", ref.id, data.name).catch(() => {});
  return ref.id;
}

/** Update element metadata (name, category, sortOrder, isVisible) */
export async function updateElement(
  elementId: string,
  data: Partial<Omit<FirestoreElement, "id" | "createdAt" | "imageBase64">>
): Promise<void> {
  await updateDoc(doc(db, "elements", elementId), data);
}

/** Delete an element */
export async function deleteElement(
  elementId: string,
  adminUid: string,
  name?: string
): Promise<void> {
  await deleteDoc(doc(db, "elements", elementId));
  // Fire-and-forget — log failure must never block element deletion
  writeAdminLog(adminUid, "template_deleted", elementId, name).catch(() => {});
}
