import {
  getPaymentSettings,
  updatePaymentSettings,
  generateDemoTransactionId,
  generateDemoOrderId,
} from "@/lib/api";

export type PaymentProviderType = "demo" | "cashfree" | "stripe";

export interface PaymentSettings {
  provider: PaymentProviderType;
  maintenanceMessage?: string;
  paymentGatewayEnabled?: boolean;
  demoSettings: {
    simulateDelay: number;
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

export { getPaymentSettings, updatePaymentSettings, generateDemoTransactionId, generateDemoOrderId };
