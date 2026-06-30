import { db } from "./firebase";
import { doc, getDoc, updateDoc, setDoc } from "firebase/firestore";

export type PaymentProviderType = "demo" | "cashfree" | "stripe";

export interface PaymentSettings {
  provider: PaymentProviderType;
  maintenanceMessage?: string;
  paymentGatewayEnabled?: boolean;
  demoSettings: {
    simulateDelay: number; // in milliseconds
  };
  cashfreeSettings?: {
    appId: string;
    secretKey: string;
    environment: "sandbox" | "production";
  };
  stripeSettings?: {
    publicKey: string;
    secretKey: string;
  };
}

export const defaultPaymentSettings: PaymentSettings = {
  provider: "demo",
  demoSettings: {
    simulateDelay: 3000,
  }
};

/**
 * Get the current payment settings from Firestore Admin configuration
 */
export async function getPaymentSettings(): Promise<PaymentSettings> {
  try {
    const ref = doc(db, "settings", "payment");
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return defaultPaymentSettings;
    }
    return { ...defaultPaymentSettings, ...snap.data() } as PaymentSettings;
  } catch (error) {
    console.warn("Failed to fetch payment settings, falling back to demo", error);
    return defaultPaymentSettings;
  }
}

/**
 * Update the payment settings in Firestore
 */
export async function updatePaymentSettings(settings: PaymentSettings): Promise<void> {
  try {
    const ref = doc(db, "settings", "payment");
    await setDoc(ref, settings, { merge: true });
  } catch (error) {
    console.error("Failed to update payment settings", error);
    throw error;
  }
}

/**
 * Generates a mock transaction ID for the demo gateway
 */
export function generateDemoTransactionId(): string {
  return `DEMO_TXN_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}

/**
 * Generates a mock order ID for the demo gateway
 */
export function generateDemoOrderId(): string {
  return `DEMO_ORD_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
}
