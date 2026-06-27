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

export type PaymentMode = "demo" | "cashfree_test" | "cashfree_live";

const PAYMENT_MODE: PaymentMode =
  (process.env.NEXT_PUBLIC_PAYMENT_MODE as PaymentMode) ?? "demo";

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

export async function createCashfreeOrder(
  req: CashfreeOrderRequest
): Promise<CashfreeOrderResponse> {
  if (IS_DEMO) {
    return {
      orderId: req.orderId,
      paymentSessionId: `demo_session_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2)}`,
      cfOrderId: `demo_cf_${Date.now()}`,
      isDemo: true,
    };
  }

  const body = {
    order_id: req.orderId,
    order_amount: req.amount,
    order_currency: req.currency,
    customer_details: {
      customer_id: req.customerEmail.replace(/[^a-z0-9]/gi, "_"),
      customer_name: req.customerName,
      customer_email: req.customerEmail,
      customer_phone: req.customerPhone,
    },
    order_meta: {
      return_url: req.returnUrl,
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

  const data = await res.json();
  return {
    orderId: req.orderId,
    paymentSessionId: data.payment_session_id,
    cfOrderId: data.cf_order_id,
    isDemo: false,
  };
}

export async function verifyCashfreePayment(
  orderId: string
): Promise<"PAID" | "PENDING" | "FAILED"> {
  if (IS_DEMO) return "PAID";

  const res = await fetch(`${API_BASE}/orders/${orderId}`, {
    headers: {
      "x-client-id": APP_ID,
      "x-client-secret": SECRET,
      "x-api-version": "2023-08-01",
    },
  });

  if (!res.ok) return "FAILED";
  const data = await res.json();
  const status = data.order_status as string;
  if (status === "PAID") return "PAID";
  if (status === "ACTIVE") return "PENDING";
  return "FAILED";
}

export { IS_DEMO };
