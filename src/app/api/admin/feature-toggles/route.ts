import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const toggles = await prisma.featureToggle.findMany();
    const map: Record<string, boolean> = {};
    for (const t of toggles) map[t.key] = t.isEnabled;
    return NextResponse.json(map);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    for (const [key, isEnabled] of Object.entries(body)) {
      await prisma.featureToggle.upsert({
        where: { key },
        update: { isEnabled: Boolean(isEnabled) },
        create: { key, isEnabled: Boolean(isEnabled) },
      });
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
