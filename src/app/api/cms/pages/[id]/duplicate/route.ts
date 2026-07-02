import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const original = await prisma.page.findUnique({ where: { id } });
    if (!original) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const duplicate = await prisma.page.create({
      data: {
        title: `${original.title} (Copy)`,
        slug: `${original.slug}-copy-${Date.now()}`,
        content: original.content,
        status: "DRAFT",
      },
    });
    return NextResponse.json(duplicate);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
