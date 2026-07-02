/* ============================================================
   WISH ME INVITES — Payment: Create Order API Route
   POST /api/payment/create-order

   SECURITY: Secret Key never sent to browser.
              All Cashfree calls happen here on the server.
   ============================================================ */

import { NextRequest, NextResponse } from "next/server";
import { createCashfreeOrder, IS_DEMO } from "@/lib/cashfree";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore, FieldValue }     from "firebase-admin/firestore";

/* ── Firebase Admin singleton ── */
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      templateId:    string;
      price:         number;
      userId:        string;
      customerName:  string;
      customerEmail: string;
      customerPhone: string;
    };

    const { templateId, price, userId, customerName, customerEmail, customerPhone } = body;

    if (!templateId || !userId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Generate unique order ID
    const orderId = `WMI_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    /* ── Call Cashfree (or demo stub) ── */
    const cfResult = await createCashfreeOrder({
      orderId,
      amount:        price,
      currency:      "INR",
      customerName:  customerName  || "Guest User",
      customerEmail: customerEmail || "guest@wishmeinvites.com",
      customerPhone: customerPhone || "9999999999",
      returnUrl:     `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://wish-me-invites.web.app"}/editor/${templateId}?payment=success`,
    });

    /* ── Save pending order to Firestore ── */
    const db = getAdminDb();
    await db.collection("orders").doc(orderId).set({
      orderId,
      userId,
      templateId,
      amount:           price,
      currency:         "INR",
      paymentStatus:    IS_DEMO ? "PAID" : "PENDING",  // demo = instant PAID
      cashfreeOrderId:  cfResult.cfOrderId,
      paymentSessionId: cfResult.paymentSessionId,
      isDemo:           IS_DEMO,
      createdAt:        FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success:          true,
      orderId,
      paymentSessionId: cfResult.paymentSessionId,
      isDemo:           IS_DEMO,
      /* In demo mode the payment is already PAID — frontend can skip checkout UI */
      alreadyPaid:      IS_DEMO,
    });

  } catch (err) {
    console.error("[Payment API] create-order error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
