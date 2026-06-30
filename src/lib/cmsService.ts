import { db } from "./firebase";
import { doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc, deleteDoc, query, where, serverTimestamp, orderBy, limit } from "firebase/firestore";

const SETTINGS_COLLECTION = "settings";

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

export async function getFeatureToggles(): Promise<FeatureToggles> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, "featureToggles");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { ...defaultFeatureToggles, ...(docSnap.data() as Partial<FeatureToggles>) };
    }
    return defaultFeatureToggles;
  } catch (error) {
    console.error("Error fetching feature toggles:", error);
    return defaultFeatureToggles;
  }
}

export async function updateFeatureToggles(settings: Partial<FeatureToggles>): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, "featureToggles");
    await setDoc(docRef, settings, { merge: true });
  } catch (error) {
    console.error("Error updating feature toggles:", error);
    throw error;
  }
}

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

export async function getSystemSettings(): Promise<SystemSettings> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, "systemSettings");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { ...defaultSystemSettings, ...(docSnap.data() as Partial<SystemSettings>) };
    }
    return defaultSystemSettings;
  } catch (error) {
    console.error("Error fetching system settings:", error);
    return defaultSystemSettings;
  }
}

export async function updateSystemSettings(settings: Partial<SystemSettings>): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, "systemSettings");
    await setDoc(docRef, settings, { merge: true });
  } catch (error) {
    console.error("Error updating system settings:", error);
    throw error;
  }
}

// --- Homepage Settings ---
export interface HomepageSettings {
  // Hero section
  heroHeading: string;
  heroSubheading: string;
  heroButtonText: string;
  heroButtonUrl: string;
  // Promo banner
  promoBannerText: string;
  promoBannerEnabled: boolean;
  // Explore Categories section
  categoriesSectionTitle: string;
  categoriesSectionSubtitle: string;
  categoryTemplates?: Record<string, string>;
  // Recent Designs section
  recentSectionTitle: string;
  recentSectionEnabled: boolean;
  // Trending section
  trendingSectionTitle: string;
  trendingSectionEnabled: boolean;
  trendingSectionOrder: number;
  trendingSectionLimit: number;
  // Tamil/SEO section
  tamilSectionEnabled: boolean;
  tamilSectionOrder: number;
  tamilSectionLimit: number;
  tamilSectionHeading: string;
  tamilSectionSubheading: string;
  tamilSectionDescription: string;
  // WhatsApp section
  whatsappSectionTitle: string;
  whatsappSectionEnabled: boolean;
  whatsappSectionOrder: number;
  whatsappSectionLimit: number;
  // Custom Sections
  weddingWebsiteSectionEnabled?: boolean;
  weddingWebsiteSectionTitle?: string;
  weddingWebsiteSectionOrder?: number;
  weddingWebsiteSectionLimit?: number;

  testimonialsSectionEnabled?: boolean;
  testimonialsSectionTitle?: string;
  testimonialsSectionOrder?: number;
  testimonialsSectionLimit?: number;
  // Newsletter
  newsletterHeading: string;
  newsletterDescription: string;
  newsletterButtonText: string;
  // Featured data
  featuredCategories: string[];
  popularTemplates: string[];
  trendingTemplates: string[];
  tamilTemplates: string[];
  whatsappTemplates: string[];
  weddingWebsiteTemplates: string[];
  testimonialsTemplates: string[];
}

const defaultHomepageSettings: HomepageSettings = {
  heroHeading: "Create Beautiful\nInvitations for Your\nSpecial Moments",
  heroSubheading: "Digital Invitations, Wedding Websites, RSVP management & top wedding vendors – everything you need in one place.",
  heroButtonText: "Explore Templates",
  heroButtonUrl: "/templates",
  promoBannerText: "🎉 Use code WELCOME20 for 20% off premium templates!",
  promoBannerEnabled: true,
  categoriesSectionTitle: "Explore by Category",
  categoriesSectionSubtitle: "Find the perfect template for your special day",
  categoryTemplates: {},
  recentSectionTitle: "Recent Designs",
  recentSectionEnabled: true,
  trendingSectionTitle: "Trending Invitation Templates",
  trendingSectionEnabled: true,
  trendingSectionOrder: 1,
  trendingSectionLimit: 12,
  tamilSectionEnabled: true,
  tamilSectionOrder: 2,
  tamilSectionLimit: 4,
  tamilSectionHeading: "Tamil Wedding Invitations",
  tamilSectionSubheading: "Traditional meets modern",
  tamilSectionDescription: "Design your traditional Tamil wedding invitation in minutes. Free templates, Muhurtham & Nakshatra fields, bilingual editor, instant PDF & WhatsApp download.",
  whatsappSectionEnabled: true,
  whatsappSectionTitle: "WhatsApp Invitation Templates",
  whatsappSectionOrder: 3,
  whatsappSectionLimit: 4,
  weddingWebsiteSectionEnabled: true,
  weddingWebsiteSectionTitle: "Explore Wedding Website Templates",
  weddingWebsiteSectionOrder: 4,
  weddingWebsiteSectionLimit: 4,
  testimonialsSectionEnabled: true,
  testimonialsSectionTitle: "Loved by Thousands of Couples",
  testimonialsSectionOrder: 5,
  testimonialsSectionLimit: 4,
  newsletterHeading: "Stay Updated",
  newsletterDescription: "Subscribe to our newsletter for the latest templates, wedding tips, and exclusive offers.",
  newsletterButtonText: "Subscribe",
  featuredCategories: [],
  popularTemplates: [],
  trendingTemplates: [],
  tamilTemplates: [],
  whatsappTemplates: [],
  weddingWebsiteTemplates: [],
  testimonialsTemplates: [],
};

export async function getHomepageSettings(): Promise<HomepageSettings> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, "homepageSettings");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { ...defaultHomepageSettings, ...(docSnap.data() as Partial<HomepageSettings>) };
    }
    return defaultHomepageSettings;
  } catch (error) {
    console.error("Error fetching homepage settings:", error);
    return defaultHomepageSettings;
  }
}

export async function updateHomepageSettings(settings: Partial<HomepageSettings>): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, "homepageSettings");
    await setDoc(docRef, settings, { merge: true });
  } catch (error) {
    console.error("Error updating homepage settings:", error);
    throw error;
  }
}

// --- CMS Pages ---
export type CmsPageStatus = "published" | "draft" | "scheduled" | "archived" | "private";
export type CmsPageType = "system" | "custom" | "legal" | "landing" | "marketing" | "blog" | "invitation";

export interface CmsPageRevision {
  id?: string;
  pageId: string;
  content: string;
  blocks: CmsBlock[];
  editorName: string;
  savedAt: any;
  note?: string;
}

export interface CmsPageSettings {
  showHeader: boolean;
  showFooter: boolean;
  showBreadcrumb: boolean;
  indexing: boolean;
  showInSearch: boolean;
  showInSitemap: boolean;
  showInMenu: boolean;
  cacheControl: string;
  customCss: string;
  customJs: string;
  bodyClasses: string;
  headScripts: string;
  footerScripts: string;
  redirectUrl?: string;
  redirectType?: "301" | "302";
}

export type CmsBlockType = 
  | "hero" 
  | "features" 
  | "cta" 
  | "statistics" 
  | "faq" 
  | "gallery" 
  | "pricing" 
  | "testimonials" 
  | "team" 
  | "newsletter" 
  | "rich-text" 
  | "image" 
  | "video" 
  | "button" 
  | "divider" 
  | "spacer" 
  | "dynamic-trending" 
  | "dynamic-latest" 
  | "dynamic-categories"
  | "custom-html";

export interface CmsBlock {
  id: string;
  type: CmsBlockType;
  order: number;
  visibility: "all" | "desktop" | "mobile";
  responsive?: boolean;
  animation?: string;
  settings?: Record<string, any>;
  content?: string; // Rich text or custom HTML
  items?: any[];    // e.g. feature list, faq items, etc.
}

export interface CmsPage {
  id?: string;
  title: string;
  internalName?: string;
  slug: string;
  systemRoute?: string;
  pageType: CmsPageType;
  content: string; // legacy or fallback
  blocks?: CmsBlock[];
  description?: string;
  shortDescription?: string;
  featuredImage?: string;
  bannerImage?: string;
  thumbnail?: string;
  breadcrumbTitle?: string;
  navigationLabel?: string;
  parentPage?: string;
  pageOrder?: number;
  templateLayout?: string;
  
  // SEO
  metaTitle: string;
  metaDescription: string;
  keywords?: string;
  focusKeyword?: string;
  secondaryKeywords?: string;
  canonicalUrl?: string;
  robots?: string;
  xmlSitemapEnabled?: boolean;
  sitemapPriority?: string;
  sitemapFrequency?: string;
  language?: string;
  region?: string;
  
  // Open Graph
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  
  // Twitter Card
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterCard?: string;
  
  // JSON-LD Schema
  seoSchema: string;
  schemaType?: string;
  
  // Status & Publishing
  status: CmsPageStatus;
  publishDate?: any;
  expireDate?: any;
  author?: string;
  approver?: string;
  
  // Visibility
  showHeader?: boolean;
  showFooter?: boolean;
  showInSitemap?: boolean;
  showInSearch?: boolean;
  showInMenu?: boolean;
  indexing?: boolean;
  requireLogin?: boolean;
  deviceRestriction?: "all" | "desktop" | "mobile" | "tablet";
  
  // Page Settings
  settings?: CmsPageSettings;
  
  // Analytics
  gaId?: string;
  gtmId?: string;
  fbPixelId?: string;
  
  // Security
  passwordProtected?: boolean;
  pagePassword?: string;
  allowedRoles?: string[];
  
  isProtected?: boolean; // Cannot be deleted (system pages)
  customCss?: string;
  customJs?: string;
  createdAt?: any;
  updatedAt?: any;
  lastPublishedAt?: any;
}

export async function createPage(pageData: Omit<CmsPage, "id">): Promise<string> {
  const docRef = await addDoc(collection(db, "pages"), {
    ...pageData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updatePage(id: string, pageData: Partial<CmsPage>): Promise<void> {
  const docRef = doc(db, "pages", id);
  await updateDoc(docRef, {
    ...pageData,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePage(id: string): Promise<void> {
  const docRef = doc(db, "pages", id);
  await deleteDoc(docRef);
}

export async function getAllPages(): Promise<CmsPage[]> {
  const q = query(collection(db, "pages"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CmsPage));
}

export async function getPageBySlug(slug: string): Promise<CmsPage | null> {
  const q = query(collection(db, "pages"), where("slug", "==", slug));
  const snapshot = await getDocs(q);
  if (!snapshot.empty) {
    return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as CmsPage;
  }
  return null;
}

export async function seedDefaultPages(): Promise<void> {
  const makeSystem = (title: string, slug: string, route: string, type: CmsPageType = "system"): Omit<CmsPage, "id" | "createdAt" | "updatedAt"> => ({
    title, internalName: title, slug, systemRoute: route, pageType: type,
    content: "", blocks: [],
    metaTitle: title + " | WishMe Invites", metaDescription: "", seoSchema: "",
    status: "published", isProtected: true,
    showHeader: true, showFooter: true, showInSitemap: true, showInSearch: true, showInMenu: false, indexing: true,
  });

  const allRoutes = [
    makeSystem("Home", "/", "/"),
    makeSystem("Templates", "templates", "/templates"),
    makeSystem("Pricing", "pricing", "/pricing"),
    makeSystem("About Us", "about-us", "/about-us", "marketing"),
    makeSystem("Contact Us", "contact-us", "/contact-us"),
    makeSystem("FAQ", "faq", "/faq"),
    makeSystem("Support", "support", "/support"),
    makeSystem("Blog", "blog", "/blog", "blog"),
    makeSystem("Privacy Policy", "privacy-policy", "/privacy-policy", "legal"),
    makeSystem("Terms & Conditions", "terms-and-conditions", "/terms-and-conditions", "legal"),
    makeSystem("Refund Policy", "refund-policy", "/refund-policy", "legal"),
    makeSystem("Cancellation Policy", "cancellation-policy", "/cancellation-policy", "legal"),
    makeSystem("Shipping Policy", "shipping-policy", "/shipping-policy", "legal"),
    makeSystem("Wedding Invitations", "wedding-invitations", "/templates?category=wedding", "invitation"),
    makeSystem("Engagement Invitations", "engagement-invitations", "/templates?category=engagement", "invitation"),
    makeSystem("Birthday Invitations", "birthday-invitations", "/templates?category=birthday", "invitation"),
    makeSystem("Baby Shower Invitations", "baby-shower-invitations", "/templates?category=baby-shower", "invitation"),
    makeSystem("Housewarming Invitations", "housewarming-invitations", "/templates?category=housewarming", "invitation"),
    makeSystem("Naming Ceremony Invitations", "naming-ceremony-invitations", "/templates?category=naming-ceremony", "invitation"),
    makeSystem("Ear Piercing Invitations", "ear-piercing-invitations", "/templates?category=ear-piercing", "invitation"),
    makeSystem("Half Saree Invitations", "half-saree-invitations", "/templates?category=half-saree", "invitation"),
    makeSystem("Arangetram Invitations", "arangetram-invitations", "/templates?category=arangetram", "invitation"),
    makeSystem("Sashtiapthapoorthi Invitations", "sashtiapthapoorthi-invitations", "/templates?category=sashtiapthapoorthi", "invitation"),
    makeSystem("Anniversary Invitations", "anniversary-invitations", "/templates?category=anniversary", "invitation"),
    makeSystem("Graduation Invitations", "graduation-invitations", "/templates?category=graduation", "invitation"),
    makeSystem("Corporate Invitations", "corporate-invitations", "/templates?category=corporate", "invitation"),
    makeSystem("Save The Date", "save-the-date", "/templates?category=save-the-date", "invitation"),
    makeSystem("Reception Invitations", "reception-invitations", "/templates?category=reception", "invitation"),
    makeSystem("Birth Announcement", "birth-announcement", "/templates?category=birth-announcement", "invitation"),
    makeSystem("Login", "login", "/login"),
    makeSystem("Register", "register", "/register"),
    makeSystem("Forgot Password", "forgot-password", "/forgot-password"),
    makeSystem("Payment Success", "payment-success", "/payment/success"),
    makeSystem("Payment Failed", "payment-failed", "/payment/failed"),
    makeSystem("Payment Cancelled", "payment-cancelled", "/payment/cancelled"),
    makeSystem("User Dashboard", "dashboard", "/dashboard"),
    makeSystem("My Invitations", "my-invitations", "/dashboard/invitations"),
    makeSystem("My Account", "my-account", "/dashboard/account"),
    { ...makeSystem("Admin Dashboard", "admin", "/admin"), indexing: false, showInSitemap: false },
    { ...makeSystem("Admin Templates", "admin-templates", "/admin/templates"), indexing: false, showInSitemap: false },
    { ...makeSystem("Admin Blog", "admin-blog", "/admin/blog"), indexing: false, showInSitemap: false },
    { ...makeSystem("Admin Pages", "admin-pages", "/admin/pages"), indexing: false, showInSitemap: false },
    { ...makeSystem("Admin Categories", "admin-categories", "/admin/categories"), indexing: false, showInSitemap: false },
    { ...makeSystem("Admin Settings", "admin-settings", "/admin/settings"), indexing: false, showInSitemap: false },
  ];

  for (const page of allRoutes) {
    const existing = await getPageBySlug(page.slug);
    if (!existing) await createPage(page);
  }
}

export async function publishPage(id: string): Promise<void> {
  await updatePage(id, { status: "published", lastPublishedAt: serverTimestamp() });
}

export async function unpublishPage(id: string): Promise<void> {
  await updatePage(id, { status: "draft" });
}

export async function duplicatePage(page: CmsPage): Promise<string> {
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = page;
  const newSlug = rest.slug + "-copy-" + Date.now().toString(36);
  return await createPage({ ...rest, title: rest.title + " (Copy)", slug: newSlug, status: "draft", isProtected: false });
}

export async function saveRevision(pageId: string, content: string, blocks: any[], editorName: string, note?: string): Promise<void> {
  await addDoc(collection(db, "pages", pageId, "revisions"), {
    pageId, content, blocks: blocks || [], editorName, note: note || "", savedAt: serverTimestamp(),
  });
}

export async function getRevisions(pageId: string): Promise<CmsPageRevision[]> {
  const q = query(collection(db, "pages", pageId, "revisions"), orderBy("savedAt", "desc"), limit(20));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as CmsPageRevision));
}

export async function getPageById(pageId: string): Promise<CmsPage | null> {
  try {
    const { getDoc: gd } = await import("firebase/firestore");
    const ref = doc(db, "pages", pageId);
    const snap = await gd(ref);
    if (snap.exists()) return { id: snap.id, ...snap.data() } as CmsPage;
    return null;
  } catch { return null; }
}


// --- CMS Blog ---
export interface BlogArticle {
  id?: string;
  title: string;
  slug: string;
  featuredImage: string;
  author: string;
  category: string;
  content: string;
  status: "published" | "draft";
  metaTitle: string;
  metaDescription: string;
  seoSchema: string;
  tags: string[];
  readingTime: string;
  createdAt?: any;
  updatedAt?: any;
}

export async function createBlog(blogData: Omit<BlogArticle, "id">): Promise<string> {
  const docRef = await addDoc(collection(db, "blogs"), {
    ...blogData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateBlog(id: string, blogData: Partial<BlogArticle>): Promise<void> {
  const docRef = doc(db, "blogs", id);
  await updateDoc(docRef, {
    ...blogData,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBlog(id: string): Promise<void> {
  const docRef = doc(db, "blogs", id);
  await deleteDoc(docRef);
}

export async function getAllBlogs(): Promise<BlogArticle[]> {
  const q = query(collection(db, "blogs"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BlogArticle));
}

export async function getBlogBySlug(slug: string): Promise<BlogArticle | null> {
  const q = query(collection(db, "blogs"), where("slug", "==", slug));
  const snapshot = await getDocs(q);
  if (!snapshot.empty) {
    return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as BlogArticle;
  }
  return null;
}
