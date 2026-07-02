import { prisma } from "./prisma";

export const CATEGORY_PREFIXES: Record<string, string> = {
  "Wedding Invitation": "WI",
  "Housewarming Invitation": "HI",
  "Baby Shower Invitation": "BSI",
  "Ear Piercing Invitation": "EPI",
  "Birthday Invitation": "BI",
  "Sashtiapthapoorthi Invitation": "SI",
  "Engagement Invitation": "EI",
  "Birth Announcement Invitation": "BAI",
  "Naming Ceremony Invitation": "NCI",
  "Half Saree Invitation": "HSI",
  "Arangetram Invitation": "ARI",
};

export function getPrefixForCategory(category: string | undefined | null): string {
  if (!category) return "GEN";
  const catLower = category.toLowerCase();
  if (catLower.includes("wedding")) return "WI";
  if (catLower.includes("housewarming")) return "HI";
  if (catLower.includes("baby shower")) return "BSI";
  if (catLower.includes("ear piercing")) return "EPI";
  if (catLower.includes("birthday")) return "BI";
  if (catLower.includes("sashtiapthapoorthi")) return "SI";
  if (catLower.includes("engagement")) return "EI";
  if (catLower.includes("birth announcement")) return "BAI";
  if (catLower.includes("naming ceremony")) return "NCI";
  if (catLower.includes("half saree")) return "HSI";
  if (catLower.includes("arangetram")) return "ARI";
  return CATEGORY_PREFIXES[category] || "GEN";
}

export async function generatePropertyId(category: string): Promise<string> {
  const prefix = getPrefixForCategory(category);
  const fullPrefix = `WMI-${prefix}-`;

  const templates = await prisma.template.findMany({
    where: {
      slug: { startsWith: fullPrefix }
    },
    select: { slug: true }
  });

  let maxSeq = 0;
  for (const t of templates) {
    const parts = t.slug.split('-');
    if (parts.length >= 3) {
      const num = parseInt(parts[2], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  const nextValue = maxSeq + 1;
  const paddedSeq = nextValue.toString().padStart(2, "0");
  return `${fullPrefix}${paddedSeq}`;
}

export async function reindexPropertyIds(deletedCategory: string): Promise<void> {
  const targetPrefix = getPrefixForCategory(deletedCategory);
  
  // We can't re-index easily without breaking existing URLs since slug is unique
  // and we use propertyId as slug. So we simply don't reindex to prevent broken links.
  console.log("Reindexing is disabled to preserve template URLs.");
}

export async function reindexFirebasePropertyIds(deletedCategory: string): Promise<void> {
  // Alias for backward compatibility
  await reindexPropertyIds(deletedCategory);
}