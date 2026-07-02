import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    await prisma.analyticsEvent.create({
      data: {
        eventName: body.eventType,
        eventData: body.metadata ? JSON.stringify(body.metadata) : null,
        userId: body.userId || undefined,
      },
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
