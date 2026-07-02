/* ============================================================
   WISH ME INVITES — Payment: Webhook Handler
   POST /api/payment/webhook

   Cashfree calls this URL after payment completes.
   We verify the HMAC signature and update Firestore.
   In demo mode, this endpoint is not called by Cashfree
   (we already set status=PAID in create-order).
   ============================================================ */

import { NextRequest, NextResponse } from "next/server";
import { createHmac }               from "crypto";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore }             from "firebase-admin/firestore";

function getAdminDb() {
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId:   process.env.FIREBASE_PROJECT_ID   ?? "wish-me-invites",
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "firebase-adminsdk-fbsvc@wish-me-invites.iam.gserviceaccount.com",
        privateKey:  (process.env.FIREBASE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
      }),
    });
  }
  return getFirestore();
}

const CASHFREE_SECRET = (process.env.APP_ENVIRONMENT === "production"
  ? process.env.CASHFREE_SECRET_KEY_PRODUCTION
  : process.env.CASHFREE_SECRET_KEY_SANDBOX) ?? "demo_secret";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();

    /* ── Verify Cashfree HMAC signature ── */
    const signature  = req.headers.get("x-webhook-signature")  ?? "";
    const timestamp  = req.headers.get("x-webhook-timestamp")  ?? "";

    // Cashfree webhook signature = HMAC-SHA256 of (timestamp + rawBody)
    const expected = createHmac("sha256", CASHFREE_SECRET)
      .update(timestamp + rawBody)
      .digest("base64");

    // In demo mode the secret is "demo_secret" — skip strict verification
    const isDemoMode = CASHFREE_SECRET === "demo_secret";
    if (!isDemoMode && signature !== expected) {
      console.warn("[Webhook] Invalid signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    const orderStatus = event?.data?.order?.order_status as string | undefined;
    const orderId     = event?.data?.order?.order_id     as string | undefined;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    const db = getAdminDb();
    const orderRef = db.collection("orders").doc(orderId);
    const snap = await orderRef.get();

    if (!snap.exists) {
      console.warn("[Webhook] Unknown orderId:", orderId);
      return NextResponse.json({ ok: true }); // Acknowledge but ignore
    }

    const paymentStatus = orderStatus === "PAID" ? "PAID" : "FAILED";

    await orderRef.update({
      paymentStatus,
      webhookReceivedAt: new Date().toISOString(),
    });

    console.log(`[Webhook] Order ${orderId} → ${paymentStatus}`);
    return NextResponse.json({ ok: true });

  } catch (err) {
    console.error("[Webhook] Error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
