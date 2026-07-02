/* ============================================================
   WISH ME INVITES — Payment: Verify API Route
   GET /api/payment/verify?templateId=xxx&userId=xxx

   Frontend polls this after Cashfree redirect to confirm
   that Firestore has PAID status before unlocking export.
   ============================================================ */

import { NextRequest, NextResponse } from "next/server";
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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const templateId = searchParams.get("templateId");
    const userId     = searchParams.get("userId");

    if (!templateId || !userId) {
      return NextResponse.json({ paid: false, error: "Missing params" }, { status: 400 });
    }

    const db = getAdminDb();
    const snap = await db.collection("orders")
      .where("userId",        "==", userId)
      .where("templateId",    "==", templateId)
      .where("paymentStatus", "==", "PAID")
      .limit(1)
      .get();

    return NextResponse.json({ paid: !snap.empty });

  } catch (err) {
    console.error("[Verify API] Error:", err);
    return NextResponse.json({ paid: false, error: "Internal error" }, { status: 500 });
  }
}
