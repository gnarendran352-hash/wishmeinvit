/* =============================================
   MIGRATE SUPABASE POSTGRESQL TEMPLATES TO MYSQL
   Reads from Supabase PostgreSQL `templates` table
   and local filesystem (public/uploads/)
   Writes to MySQL via Prisma
   ============================================= */

import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });

const prisma = new PrismaClient();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

const STATUS_MAP: Record<string, "DRAFT" | "PUBLISHED" | "ARCHIVED"> = {
  draft: "DRAFT",
  published: "PUBLISHED",
  hidden: "ARCHIVED",
};

async function main() {
  console.log("=== SUPABASE POSTGRESQL → MYSQL TEMPLATE MIGRATION ===\n");

  // 1. Fetch all templates from Supabase
  const { data: supabaseTemplates, error } = await supabase
    .from("templates")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Failed to fetch Supabase templates:", error.message);
    process.exit(1);
  }

  console.log(`Found ${supabaseTemplates?.length ?? 0} templates in Supabase\n`);

  let migrated = 0;
  let skipped = 0;
  let failed = 0;

  for (const st of supabaseTemplates ?? []) {
    const id = st.id;
    if (!id) {
      skipped++;
      continue;
    }

    try {
      // 2. Extract storage folder from template_url
      const templateUrl = st.template_url || "";
      const storagePrefix = `${SUPABASE_URL}/storage/v1/object/public/templates/`;
      const storageFolder = templateUrl.startsWith(storagePrefix)
        ? templateUrl.slice(storagePrefix.length).split("/")[0]
        : id;

      console.log(`  📂 Storage folder: ${storageFolder}`);

      // 3. Read template.json from local filesystem
      const templateJsonPath = path.join(UPLOAD_ROOT, storageFolder, "template.json");
      console.log(`  📄 Looking for: ${templateJsonPath}`);
      console.log(`  📄 Exists: ${fs.existsSync(templateJsonPath)}`);
      let canvasJson: any = null;
      if (fs.existsSync(templateJsonPath)) {
        const raw = fs.readFileSync(templateJsonPath, "utf-8");
        canvasJson = JSON.parse(raw);
        console.log(`  📄 Loaded canvasJson: ${JSON.stringify(canvasJson).length} chars`);
      } else {
        console.log(`  ⚠️  ${id}: template.json not found at ${templateJsonPath}, skipping canvas data`);
      }

      // 4. Read preview image as base64 (for thumbnailUrl)
      let thumbnailUrl: string | null = null;
      const previewImgPath = path.join(UPLOAD_ROOT, storageFolder, "preview.png");
      if (fs.existsSync(previewImgPath)) {
        const imgBuffer = fs.readFileSync(previewImgPath);
        const base64 = imgBuffer.toString("base64");
        thumbnailUrl = `data:image/png;base64,${base64}`;
      }

      // 4. Find or create category
      const categorySlug = (st.category || "wedding").toLowerCase().replace(/\s+/g, "-");
      let category = await prisma.templateCategory.findFirst({
        where: { slug: categorySlug },
      });
      if (!category) {
        category = await prisma.templateCategory.create({
          data: {
            name: st.category || "Wedding",
            slug: categorySlug,
            description: null,
          },
        });
        console.log(`  📁 Created category: ${category.name}`);
      }

      // 5. Parse tags
      const tagNames: string[] = Array.isArray(st.tags) ? st.tags.map(String) : [];
      const tagRecords: { id: string }[] = [];
      for (const tagName of tagNames) {
        const slug = tagName.toLowerCase().replace(/\s+/g, "-");
        let tag = await prisma.templateTag.findFirst({ where: { slug } });
        if (!tag) {
          tag = await prisma.templateTag.create({ data: { name: tagName, slug } });
        }
        tagRecords.push({ id: tag.id });
      }

      // 6. Map status
      const status = STATUS_MAP[st.status?.toLowerCase() ?? ""] ?? "DRAFT";

      // 7. Parse timestamps
      const createdAt = st.created_at ? new Date(st.created_at) : new Date();
      const updatedAt = st.updated_at ? new Date(st.updated_at) : new Date();

      // 8. Create template
      await prisma.template.create({
        data: {
          id,
          slug: st.propertyId || id,
          title: st.name || "Untitled Template",
          description: null,
          categoryId: category.id,
          isPremium: Boolean(st.isPremium),
          price: st.price ? parseFloat(String(st.price)) : 0,
          thumbnailUrl,
          previewUrl: thumbnailUrl,
          canvasJson: canvasJson as any,
          templateJson: canvasJson ? { importedFrom: "supabase", migratedAt: new Date().toISOString() } : undefined,
          storagePath: storageFolder ? `templates/${storageFolder}` : null,
          status,
          downloads: 0,
          views: 0,
          createdAt,
          updatedAt,
          tags: {
            connect: tagRecords,
          },
        },
      });

      console.log(`  ✅ ${id}: ${st.name} [${status}]`);
      migrated++;
    } catch (e: any) {
      console.error(`  ❌ ${id}: ${e.message}`);
      failed++;
    }
  }

  console.log("\n=== MIGRATION SUMMARY ===");
  console.log(`Migrated:  ${migrated}`);
  console.log(`Skipped:   ${skipped}`);
  console.log(`Failed:    ${failed}`);
  console.log(`Total:     ${supabaseTemplates?.length ?? 0}`);

  await prisma.$disconnect();
}

main().catch(e => {
  console.error("Fatal:", e.message);
  process.exit(1);
});
