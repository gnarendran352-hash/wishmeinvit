import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const category = searchParams.get("category");

  try {
    const where: any = {};
    if (status) where.status = status.toUpperCase();
    if (category) where.category = { slug: category };

    const templates = await prisma.template.findMany({
      where,
      include: { category: { select: { name: true, slug: true } }, TemplateToTags: { include: { template_tags: true } } },
      orderBy: { createdAt: "desc" },
    });
    const response = templates.map(t => ({
      ...t,
      category: t.category?.name ?? null,
      tags: t.TemplateToTags.map(tt => tt.template_tags.name),
    }));
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    let categoryId = body.categoryId;
    if (!categoryId && typeof body.category === "string" && body.category.trim().length > 0) {
      const catName = body.category.trim();
      let category = await prisma.templateCategory.findFirst({ where: { OR: [{ name: catName }, { slug: catName }] } });
      if (!category) {
        category = await prisma.templateCategory.create({
          data: {
            name: catName,
            slug: catName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
          },
        });
      }
      categoryId = category.id;
    }

    if (!categoryId) {
      let defaultCategory = await prisma.templateCategory.findUnique({ where: { name: "Wedding" } });
      if (!defaultCategory) {
        defaultCategory = await prisma.templateCategory.create({
          data: {
            name: "Wedding",
            slug: "wedding",
          },
        });
      }
      categoryId = defaultCategory.id;
    }

    const template = await prisma.template.create({
      data: {
        title: body.name || body.title || "Untitled",
        slug: body.slug || `template-${Date.now()}`,
        description: body.description,
        categoryId: categoryId,
        isPremium: body.isPremium ?? false,
        price: body.price ?? 0,
        thumbnailUrl: body.thumbnailUrl || body.thumbnailBase64 || body.thumbnail,
        previewUrl: body.previewUrl || body.preview_url,
        canvasJson: body.canvasJson,
        templateJson: body.templateJson,
        status: body.status ? body.status.toUpperCase() : "DRAFT",
      },
      include: { category: true, TemplateToTags: { include: { template_tags: true } } },
    });
const response = {
      ...template,
      name: template.title,
      category: template.category?.name ?? null,
      tags: template.TemplateToTags.map((tt: any) => tt.template_tags.name),
    };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
