import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, getAdminSession, clearSessionCookie } from "@/lib/session";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({ user: session });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}

export async function POST(request: Request) {
  if ((process.env.AUTH_PROVIDER || "firebase") !== "local") {
    return NextResponse.json({ error: "Local auth is disabled" }, { status: 404 });
  }
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Account is inactive" }, { status: 403 });
    }

    const role = (user.role || "").toUpperCase();
    if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Not authorized for admin access" }, { status: 403 });
    }

    const session = {
      uid: user.firebaseUid || user.id,
      email: user.email,
      role: user.role,
    };

    await clearSessionCookie();
    await createSessionCookie(session);

    return NextResponse.json({ user: session });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
