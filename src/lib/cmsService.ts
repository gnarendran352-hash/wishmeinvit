import { db } from "./firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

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
  heroHeading: string;
  heroSubheading: string;
  heroButtonText: string;
  heroButtonUrl: string;
  // Background images will be handled via media library later
  featuredCategories: string[];
  popularTemplates: string[];
  newsletterHeading: string;
  newsletterDescription: string;
  newsletterButtonText: string;
}

const defaultHomepageSettings: HomepageSettings = {
  heroHeading: "Create Stunning Invitations",
  heroSubheading: "Beautiful digital invitations for your special moments",
  heroButtonText: "Explore Templates",
  heroButtonUrl: "/templates",
  featuredCategories: [],
  popularTemplates: [],
  newsletterHeading: "Stay Updated",
  newsletterDescription: "Subscribe to our newsletter for the latest templates.",
  newsletterButtonText: "Subscribe",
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
