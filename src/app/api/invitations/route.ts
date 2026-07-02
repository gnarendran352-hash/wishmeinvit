import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const invitation = await prisma.invitation.create({
      data: {
        userId: body.userId || body.uid || "unknown",
        templateId: body.templateId,
        slug: body.slug,
        brideName: body.metadata?.brideName,
        groomName: body.metadata?.groomName,
        eventDate: body.metadata?.eventDate ? new Date(body.metadata.eventDate) : undefined,
        venue: body.metadata?.venue,
        customDataJson: JSON.stringify({
          ...body.metadata,
          canvasJson: body.canvasJson,
          previewDataUrl: body.previewDataUrl,
          canvasWidth: body.canvasWidth,
          canvasHeight: body.canvasHeight,
          watermarked: body.watermarked,
          isPremium: body.isPremium,
        }),
        bgMusicUrl: body.metadata?.bgMusicUrl,
        status: "PUBLISHED",
      },
    });
    return NextResponse.json(invitation);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
