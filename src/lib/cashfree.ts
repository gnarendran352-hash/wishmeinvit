/* ============================================================
   WISH ME INVITES — CASHFREE PAYMENT SYSTEM v2
   ─────────────────────────────────────────────────────────────
   Canva-style Premium Purchase System.

   PAYMENT_MODE controls:
     "demo"          — simulated payment, no real charge
     "cashfree_test" — Cashfree sandbox (test credentials)
     "cashfree_live" — Cashfree production (live credentials)

   Switching to live requires only changing PAYMENT_MODE.
   No editor changes needed.
   ============================================================ */

import {
  isValidEmail,
  isValidHttpUrl,
  isValidPhoneNumber,
  normalizeEmail,
} from "./validation";

export type PaymentMode = "demo" | "cashfree_test" | "cashfree_live";

const VALID_PAYMENT_MODES: readonly PaymentMode[] = [
  "demo",
  "cashfree_test",
  "cashfree_live",
];

function resolvePaymentMode(value: string | undefined): PaymentMode {
  const normalized = value?.trim().toLowerCase();
  if (normalized && (VALID_PAYMENT_MODES as readonly string[]).includes(normalized)) {
    return normalized as PaymentMode;
  }
  return "demo";
}

const PAYMENT_MODE: PaymentMode = resolvePaymentMode(
  process.env.NEXT_PUBLIC_PAYMENT_MODE
);

export function getPaymentMode(): PaymentMode {
  return PAYMENT_MODE;
}

export function isDemoMode(): boolean {
  return PAYMENT_MODE === "demo";
}

export function isCashfreeLive(): boolean {
  return PAYMENT_MODE === "cashfree_live";
}

/* ─────────────────────────────────────────────────────────────
   INTERFACES
   ──────────────────────────────────────────────────────────── */

export interface CashfreeOrderRequest {
  orderId:       string;
  amount:        number;
  currency:      string;
  customerName:  string;
  customerEmail: string;
  customerPhone: string;
  returnUrl:     string;
}

export interface CashfreeOrderResponse {
  orderId:          string;
  paymentSessionId: string;
  cfOrderId:        string;
  isDemo:           boolean;
}

export interface PurchaseRecord {
  orderId:       string;
  userId:        string;
  templateId:    string;
  amount:        number;
  currency:      string;
  paid:          boolean;
  paymentStatus: "PAID" | "PENDING" | "FAILED";
  paymentMethod: "demo_cashfree" | "cashfree_test" | "cashfree_live";
  isDemo:        boolean;
  cfOrderId:     string;
  purchasedAt:   unknown; // Firestore Timestamp
  createdAt:     unknown;
}

/* ─────────────────────────────────────────────────────────────
   CHECK IF USER HAS PURCHASED A TEMPLATE
   Reads from both purchases (primary) and orders (fallback)
   ──────────────────────────────────────────────────────────── */

export async function checkTemplatePurchased(
  userId: string,
  templateId: string
): Promise<boolean> {
  try {
    const { getDoc, doc, collection, getDocs, query, where } =
      await import("firebase/firestore");
    const { db } = await import("@/lib/firebase");

    const purchaseDoc = await getDoc(
      doc(db, "purchases", `${userId}_${templateId}`)
    );
    if (purchaseDoc.exists() && purchaseDoc.data()?.paid === true) return true;

    const q = query(
      collection(db, "orders"),
      where("userId", "==", userId),
      where("templateId", "==", templateId),
      where("paymentStatus", "==", "PAID")
    );
    const snap = await getDocs(q);
    return !snap.empty;
  } catch {
    return false;
  }
}

/* ─────────────────────────────────────────────────────────────
   CREATE PURCHASE RECORD IN FIRESTORE
   Saves to both purchases (primary) and orders (legacy)
   ──────────────────────────────────────────────────────────── */

export async function createPurchaseRecord(
  userId: string,
  templateId: string,
  amount: number,
  currency: string,
  paymentMode: PaymentMode
): Promise<string> {
  const { doc, setDoc, serverTimestamp } = await import("firebase/firestore");
  const { db } = await import("@/lib/firebase");

  const orderId = `WMI_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase()}`;

  const purchaseData: PurchaseRecord = {
    orderId,
    userId,
    templateId,
    amount,
    currency,
    paid: true,
    paymentStatus: "PAID",
    paymentMethod:
      paymentMode === "cashfree_live"
        ? "cashfree_live"
        : paymentMode === "cashfree_test"
          ? "cashfree_test"
          : "demo_cashfree",
    isDemo: paymentMode === "demo",
    cfOrderId:
      paymentMode === "demo"
        ? `demo_cf_${Date.now()}`
        : `cf_${Date.now()}`,
    purchasedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  };

  await Promise.all([
    setDoc(doc(db, "purchases", `${userId}_${templateId}`), purchaseData),
    setDoc(doc(db, "orders", orderId), purchaseData),
  ]);

  return orderId;
}

/* ─────────────────────────────────────────────────────────────
   CASHFREE ORDER CREATION
   In demo mode, returns a fake session immediately.
   In live mode, calls the Cashfree REST API.
   ──────────────────────────────────────────────────────────── */

const ENV = PAYMENT_MODE === "cashfree_live" ? "production" : "sandbox";

const APP_ID =
  PAYMENT_MODE === "cashfree_live"
    ? (process.env.CASHFREE_APP_ID_PRODUCTION ?? "")
    : PAYMENT_MODE === "cashfree_test"
      ? (process.env.CASHFREE_APP_ID_SANDBOX ?? "")
      : "demo_app_id";

const SECRET =
  PAYMENT_MODE === "cashfree_live"
    ? (process.env.CASHFREE_SECRET_KEY_PRODUCTION ?? "")
    : PAYMENT_MODE === "cashfree_test"
      ? (process.env.CASHFREE_SECRET_KEY_SANDBOX ?? "")
      : "demo_secret";

const API_BASE =
  PAYMENT_MODE === "cashfree_live"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

const IS_DEMO = PAYMENT_MODE === "demo";

function assertCashfreeCredentials(): void {
  if (!APP_ID || !SECRET) {
    throw new Error(
      "Cashfree credentials are not configured for the selected payment mode."
    );
  }
}

function validateOrderRequest(req: CashfreeOrderRequest): CashfreeOrderRequest {
  const orderId = req.orderId.trim();
  if (!/^[A-Za-z0-9_-]{3,45}$/.test(orderId)) {
    throw new Error(
      "Order ID must be 3-45 characters using letters, numbers, underscores, or hyphens."
    );
  }

  if (!Number.isFinite(req.amount) || req.amount <= 0) {
    throw new Error("Order amount must be a positive number.");
  }
  if (req.amount > 10_000_000) {
    throw new Error("Order amount exceeds the supported limit.");
  }

  const currency = req.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("Currency must be a 3-letter ISO code.");
  }

  const customerName = req.customerName.trim();
  if (!customerName) {
    throw new Error("Customer name is required.");
  }

  const customerEmail = normalizeEmail(req.customerEmail);
  if (!isValidEmail(customerEmail)) {
    throw new Error("A valid customer email is required.");
  }

  const customerPhone = req.customerPhone.trim();
  if (!isValidPhoneNumber(customerPhone)) {
    throw new Error("A valid customer phone number is required.");
  }

  const returnUrl = req.returnUrl.trim();
  if (!isValidHttpUrl(returnUrl)) {
    throw new Error("A valid HTTP(S) return URL is required.");
  }

  return {
    orderId,
    amount: Math.round(req.amount * 100) / 100,
    currency,
    customerName,
    customerEmail,
    customerPhone,
    returnUrl,
  };
}

export async function createCashfreeOrder(
  req: CashfreeOrderRequest
): Promise<CashfreeOrderResponse> {
  const order = validateOrderRequest(req);

  if (IS_DEMO) {
    return {
      orderId: order.orderId,
      paymentSessionId: `demo_session_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2)}`,
      cfOrderId: `demo_cf_${Date.now()}`,
      isDemo: true,
    };
  }

  assertCashfreeCredentials();

  const body = {
    order_id: order.orderId,
    order_amount: order.amount,
    order_currency: order.currency,
    customer_details: {
      customer_id: order.customerEmail.replace(/[^a-z0-9]/gi, "_"),
      customer_name: order.customerName,
      customer_email: order.customerEmail,
      customer_phone: order.customerPhone,
    },
    order_meta: {
      return_url: order.returnUrl,
    },
  };

  const res = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-client-id": APP_ID,
      "x-client-secret": SECRET,
      "x-api-version": "2023-08-01",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Cashfree API error ${res.status}: ${err}`);
  }

  const data = (await res.json()) as {
    payment_session_id?: unknown;
    cf_order_id?: unknown;
  };

  if (
    typeof data.payment_session_id !== "string" ||
    !data.payment_session_id ||
    data.cf_order_id == null
  ) {
    throw new Error("Cashfree API returned an invalid order response.");
  }

  return {
    orderId: order.orderId,
    paymentSessionId: data.payment_session_id,
    cfOrderId: String(data.cf_order_id),
    isDemo: false,
  };
}

export async function verifyCashfreePayment(
  orderId: string
): Promise<"PAID" | "PENDING" | "FAILED"> {
  const trimmedOrderId = orderId.trim();
  if (!trimmedOrderId) {
    throw new Error("Order ID is required to verify payment.");
  }

  if (IS_DEMO) return "PAID";
  assertCashfreeCredentials();

  try {
    const res = await fetch(
      `${API_BASE}/orders/${encodeURIComponent(trimmedOrderId)}`,
      {
        headers: {
          "x-client-id": APP_ID,
          "x-client-secret": SECRET,
          "x-api-version": "2023-08-01",
        },
      }
    );

    if (!res.ok) return "FAILED";
    const data = (await res.json()) as { order_status?: unknown };
    const status = typeof data.order_status === "string" ? data.order_status : "";
    if (status === "PAID") return "PAID";
    if (status === "ACTIVE") return "PENDING";
    return "FAILED";
  } catch {
    return "FAILED";
  }
}

export { IS_DEMO };
