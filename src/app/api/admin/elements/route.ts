import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const elements = await prisma.templateElement.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(elements);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const element = await prisma.templateElement.create({
      data: {
        templateId: body.templateId,
        type: body.type || "IMAGE",
        data: body.data || {},
      },
    });
    return NextResponse.json(element);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
