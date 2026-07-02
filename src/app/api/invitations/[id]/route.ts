import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const invitation = await prisma.invitation.findUnique({
      where: { id },
      include: { user: true, template: true, rsvps: true },
    });
    if (!invitation) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const metadata = typeof invitation.customDataJson === "string"
      ? JSON.parse(invitation.customDataJson)
      : invitation.customDataJson || {};
    const response = {
      ...invitation,
      metadata,
      canvasJson: metadata.canvasJson,
      previewDataUrl: metadata.previewDataUrl,
      canvasWidth: metadata.canvasWidth,
      canvasHeight: metadata.canvasHeight,
      watermarked: metadata.watermarked,
      isPremium: metadata.isPremium,
    };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const invitation = await prisma.invitation.create({
      data: {
        userId: body.userId,
        templateId: body.templateId,
        slug: body.slug,
        brideName: body.metadata?.brideName,
        groomName: body.metadata?.groomName,
        eventDate: body.metadata?.eventDate ? new Date(body.metadata.eventDate) : undefined,
        venue: body.metadata?.venue,
        customDataJson: body.metadata,
        bgMusicUrl: body.metadata?.bgMusicUrl,
        status: "PUBLISHED",
      },
    });
    return NextResponse.json(invitation);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
