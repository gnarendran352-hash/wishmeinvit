import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const blog = await prisma.blog.findUnique({
      where: { id },
      include: { category: true, seoMetadata: true },
    });
    if (!blog) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const response = { ...blog, category: blog.category?.name ?? null };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    let categoryId = body.categoryId;

    if (!categoryId && typeof body.category === "string" && body.category.trim().length > 0) {
      let category = await prisma.blogCategory.findUnique({ where: { name: body.category.trim() } });
      if (!category) {
        category = await prisma.blogCategory.create({
          data: {
            name: body.category.trim(),
            slug: body.category.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
          },
        });
      }
      categoryId = category.id;
    }

    if (!categoryId) {
      let defaultCategory = await prisma.blogCategory.findUnique({ where: { name: "General" } });
      if (!defaultCategory) {
        defaultCategory = await prisma.blogCategory.create({
          data: { name: "General", slug: "general" },
        });
      }
      categoryId = defaultCategory.id;
    }

    const blog = await prisma.blog.update({
      where: { id },
      data: {
        title: body.title,
        slug: body.slug,
        excerpt: body.excerpt || body.metaDescription,
        content: body.content,
        featuredImage: body.featuredImage,
        author: body.author,
        categoryId,
        status: body.status === "published" ? "PUBLISHED" : "DRAFT",
      },
      include: { category: true },
    });
    const response = { ...blog, category: blog.category?.name ?? null };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.blog.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
