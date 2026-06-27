import { db } from "./firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

export interface PaymentSettings {
  paymentGatewayEnabled: boolean;
  paymentGatewayName: string;
  sandboxMode: boolean;
  maintenanceMessage: string;
}

const SETTINGS_DOC_ID = "paymentGateway";
const SETTINGS_COLLECTION = "settings";

const defaultSettings: PaymentSettings = {
  paymentGatewayEnabled: false,
  paymentGatewayName: "Cashfree",
  sandboxMode: true,
  maintenanceMessage: "Online payment will be available soon.",
};

/**
 * Retrieves the global payment settings from Firestore.
 */
export async function getPaymentSettings(): Promise<PaymentSettings> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return { ...defaultSettings, ...(docSnap.data() as Partial<PaymentSettings>) };
    } else {
      // If document doesn't exist yet, return defaults
      return defaultSettings;
    }
  } catch (error) {
    console.error("Error fetching payment settings:", error);
    return defaultSettings; // fallback to disabled state
  }
}

/**
 * Updates the global payment settings in Firestore.
 */
export async function updatePaymentSettings(settings: PaymentSettings): Promise<void> {
  try {
    const docRef = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    await setDoc(docRef, settings, { merge: true });
  } catch (error) {
    console.error("Error updating payment settings:", error);
    throw error;
  }
}
