import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const blog = await prisma.blog.findUnique({
      where: { slug },
      include: { category: true, seoMetadata: true },
    });
    if (!blog) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const response = { ...blog, category: blog.category?.name ?? null };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
