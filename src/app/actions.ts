"use server";

import { prisma } from "@/lib/prisma";

export async function getUserPurchasedTemplates(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({ where: { firebaseUid: userId } });
  if (!user) return [];
  const purchases = await prisma.purchase.findMany({
    where: { userId: user.id },
    select: { templateId: true }
  });
  return purchases.map(p => p.templateId);
}
