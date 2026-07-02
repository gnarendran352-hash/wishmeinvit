import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const pages = await prisma.page.findMany({
      include: { seoMetadata: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(pages);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const page = await prisma.page.create({
      data: {
        title: body.title,
        slug: body.slug,
        content: body.content || "",
        status: body.status || "DRAFT",
      },
      include: { seoMetadata: true },
    });
    return NextResponse.json(page);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
