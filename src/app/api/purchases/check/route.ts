import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, templateId } = body;

    if (!userId || !templateId) {
      return NextResponse.json({ purchased: false }, { status: 200 });
    }

    const purchase = await prisma.purchase.findFirst({
      where: {
        userId,
        templateId,
      },
      include: { template: true },
    });

    return NextResponse.json({ purchased: !!purchase, purchase });
  } catch (e: any) {
    return NextResponse.json({ purchased: false, error: e.message }, { status: 200 });
  }
}
