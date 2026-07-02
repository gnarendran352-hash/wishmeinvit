import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const template = await prisma.template.findUnique({
      where: { id },
      include: { category: true, TemplateToTags: { include: { template_tags: true } } },
    });
    if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const response = {
      ...template,
      name: template.title,
      category: template.category?.name ?? null,
      tags: template.TemplateToTags.map(tt => tt.template_tags.name),
    };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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

    const updateData: any = {
      title: body.name ?? body.title,
      description: body.description,
      isPremium: body.isPremium,
      price: body.price,
      thumbnailUrl: body.thumbnailUrl || body.thumbnailBase64 || body.thumbnail,
      previewUrl: body.previewUrl || body.preview_url,
      canvasJson: body.canvasJson,
      templateJson: body.templateJson,
      status: body.status ? body.status.toUpperCase() : undefined,
    };
    if (categoryId) updateData.categoryId = categoryId;

    const template = await prisma.template.update({
      where: { id },
      data: updateData,
      include: { category: true, TemplateToTags: { include: { template_tags: true } } },
    });
    const response = {
      ...template,
      name: template.title,
      category: template.category?.name ?? null,
      tags: template.TemplateToTags.map(tt => tt.template_tags.name),
    };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await prisma.template.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
