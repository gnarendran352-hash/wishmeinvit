import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const invitations = await prisma.invitation.findMany({
      include: { user: true, template: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(invitations);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
