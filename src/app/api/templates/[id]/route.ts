import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const template = await prisma.template.findUnique({
      where: { id },
      include: { category: true, TemplateToTags: { include: { template_tags: true } } },
    });
    if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const response = {
      ...template,
      category: template.category?.name ?? null,
      tags: template.TemplateToTags.map(tt => tt.template_tags.name),
    };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const template = await prisma.template.update({
      where: { id },
      data: {
        title: body.name ?? body.title,
        description: body.description,
        categoryId: body.categoryId,
        isPremium: body.isPremium,
        price: body.price,
        thumbnailUrl: body.thumbnailUrl || body.thumbnailBase64 || body.thumbnail,
        previewUrl: body.previewUrl || body.preview_url,
        canvasJson: body.canvasJson,
        templateJson: body.templateJson,
        status: body.status ? body.status.toUpperCase() : undefined,
      },
      include: { category: true, TemplateToTags: { include: { template_tags: true } } },
    });
    const response = {
      ...template,
      category: template.category?.name ?? null,
      tags: template.TemplateToTags.map(tt => tt.template_tags.name),
    };
    return NextResponse.json(response);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.template.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
