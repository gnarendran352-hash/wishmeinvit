import { NextResponse } from "next/server";
import { prisma, PublishStatus } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      name,
      category,
      tags,
      canvasJSON,
      thumbnailBase64,
      canvasWidth,
      canvasHeight,
      isPremium,
      price,
      status,
    } = body;

    if (!name || !category) {
      return NextResponse.json({ error: "name and category are required" }, { status: 400 });
    }

    let categoryRecord = await prisma.templateCategory.findFirst({
      where: { OR: [{ name: category }, { slug: category }] },
    });

    if (!categoryRecord) {
      categoryRecord = await prisma.templateCategory.create({
        data: {
          name: category,
          slug: category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        },
      });
    }

    const isUpdate = typeof id === "string" && id.trim().length > 0;

    let parsedCanvas: any = typeof canvasJSON === "string" ? JSON.parse(canvasJSON) : canvasJSON;
    if (typeof canvasWidth === "number") parsedCanvas.width = canvasWidth;
    if (typeof canvasHeight === "number") parsedCanvas.height = canvasHeight;
    const canvasJson = JSON.stringify(parsedCanvas);

    const statusValue =
      typeof status === "string" && status.toLowerCase() === "published"
        ? PublishStatus.PUBLISHED
        : PublishStatus.DRAFT;

    const commonData: any = {
      title: name,
      description: name,
      categoryId: categoryRecord.id,
      canvasJson,
      thumbnailUrl: thumbnailBase64 || body.thumbnailUrl,
      previewUrl: thumbnailBase64 || body.previewUrl,
      status: statusValue,
    };

    if (typeof isPremium === "boolean") commonData.isPremium = isPremium;
    if (typeof price === "number") commonData.price = price;

    let template;
    let created = false;
    if (isUpdate) {
      try {
      template = await prisma.template.update({
        where: { id },
        data: commonData,
        include: { category: true },
      });
    } catch {
      template = await prisma.template.create({
        data: {
          ...commonData,
          id,
          slug: `template-${id}`,
        },
        include: { category: true },
      });
      created = true;
    }
  } else {
    const slug =
      typeof name === "string"
        ? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now().toString(36)
        : `template-${Date.now()}`;

    template = await prisma.template.create({
      data: {
        ...commonData,
        slug,
      },
      include: { category: true },
    });
    created = true;
  }

  if (created && Array.isArray(tags) && tags.length > 0) {
    const uniqueTags = Array.from(new Set(tags.map((t: string) => String(t).trim()).filter(Boolean)));
    for (const tagName of uniqueTags) {
      const slug = tagName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const tag = await prisma.templateTag.upsert({
        where: { slug },
        create: { name: tagName, slug },
        update: { name: tagName },
      });
      await prisma.templateToTags.create({
        data: {
          A: template.id,
          B: tag.id,
        },
      });
    }
  }

  const result = {
    ...template,
    name: template.title,
    category: template.category?.name ?? null,
  };
  return NextResponse.json(result);
  } catch (e: any) {
    console.error("Template upload error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
