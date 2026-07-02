import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    if (searchParams.get("secret") !== "wmi-backfill-secret") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const templates = await prisma.template.findMany({
      include: { category: true }
    });
    
    let updatedCount = 0;
    let skippedCount = 0;

    for (const t of templates) {
      if (!t.slug || t.slug.includes("template-")) {
        const slug = `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        await prisma.template.update({
          where: { id: t.id },
          data: { slug }
        });
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Backfill complete. Updated ${updatedCount} templates. Skipped ${skippedCount} templates.`,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
