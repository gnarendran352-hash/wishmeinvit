import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const status = (body.status || "draft").toLowerCase();
    const statusMap: Record<string, "DRAFT" | "PUBLISHED" | "ARCHIVED"> = {
      draft: "DRAFT",
      published: "PUBLISHED",
      hidden: "ARCHIVED",
      archived: "ARCHIVED",
    };

    const template = await prisma.template.update({
      where: { id },
      data: { status: statusMap[status] ?? "DRAFT" },
    });
    return NextResponse.json(template);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
