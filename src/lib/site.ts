export const SITE_URL = "https://www.wishmeinvites.com";
export const SITE_NAME = "Wish me Invites";
export const SITE_TITLE =
  "Wish me Invites – Create Stunning Digital Wedding Invitations";
export const SITE_TEMPLATE_TITLE = `%s | ${SITE_NAME}`;
export const SITE_DESCRIPTION =
  "Design beautiful digital wedding invitations in minutes. 20+ premium templates, Canva-style editor, Google Maps QR codes, and instant WhatsApp sharing. Free, no login required.";
export const SITE_SHORT_DESCRIPTION =
  "Design beautiful wedding invitations with premium templates, a powerful editor, and instant WhatsApp sharing. Free. No signup.";
export const SITE_KEYWORDS = [
  "wedding invitation",
  "wedding card maker",
  "digital invitation",
  "wedding template",
  "WhatsApp wedding invite",
  "QR code wedding",
  "free wedding card",
  "online invitation maker",
  "Indian wedding card",
  "Wish me Invites",
  "wishmeinvites",
];
export const SITE_LOCALE = "en_US";
export const SITE_THEME_COLOR = "#722F37";
export const SITE_LOGO_PATH = "/logo.png";
export const SITE_OG_IMAGE = "/wishmeinvites/tamil-inviites-01.jpg";

export const PUBLIC_PAGES = [
  { path: "/", changeFrequency: "weekly" as const, priority: 1 },
  { path: "/templates", changeFrequency: "daily" as const, priority: 0.9 },
  { path: "/e-invites", changeFrequency: "weekly" as const, priority: 0.8 },
  { path: "/wedding-website", changeFrequency: "weekly" as const, priority: 0.8 },
  { path: "/whatsapp-invites", changeFrequency: "weekly" as const, priority: 0.8 },
  { path: "/rsvp", changeFrequency: "monthly" as const, priority: 0.7 },
  { path: "/blog", changeFrequency: "weekly" as const, priority: 0.6 },
];
