import { initializeApp, getApps, getApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { prisma } from "@/lib/prisma";

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
    }),
  });
}

const auth = getAuth(getApp());

export async function verifyFirebaseIdToken(idToken: string) {
  const decoded = await auth.verifyIdToken(idToken);
  return decoded;
}

export async function getAdminUser(firebaseUid: string) {
  const user = await prisma.user.findUnique({
    where: { firebaseUid },
  });
  return user;
}

export async function requireAdmin(idToken: string) {
  const decoded = await verifyFirebaseIdToken(idToken);
  const user = await getAdminUser(decoded.uid);
  if (!user) {
    throw new Error("User not found in database");
  }
  const allowed = ["ADMIN", "SUPER_ADMIN", "EDITOR", "MODERATOR"];
  const role = (user.role || "").toUpperCase();
  if (!allowed.includes(role)) {
    throw new Error("Forbidden: insufficient role");
  }
  if (user.status && user.status !== "ACTIVE") {
    throw new Error("User is inactive");
  }
  return { uid: decoded.uid, email: decoded.email, role: user.role, status: user.status };
}

export async function getAdminUserFromRequest(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) throw new Error("Missing Authorization header");
  return requireAdmin(token);
}
