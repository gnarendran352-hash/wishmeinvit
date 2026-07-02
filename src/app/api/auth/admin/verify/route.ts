import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const idToken = body.idToken;
    if (!idToken || typeof idToken !== "string") {
      return NextResponse.json({ error: "idToken is required" }, { status: 400 });
    }

    const adminUser = await requireAdmin(idToken);
    return NextResponse.json({ user: adminUser });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 401 });
  }
}
