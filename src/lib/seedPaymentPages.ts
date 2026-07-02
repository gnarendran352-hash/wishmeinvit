"use server";

import { prisma } from "./prisma";
import type { CmsPage } from "./types";

const PAYMENT_PAGES: Partial<CmsPage>[] = [
  {
    slug: "premium-checkout",
    title: "Premium Checkout",
    type: "system",
    status: "published",
    isSystem: true,
    blocks: [
      {
        id: "block-1",
        type: "heading",
        visible: true,
        order: 0,
        content: { text: "Unlock Premium Template", level: 1, align: "center" },
      },
      {
        id: "block-2",
        type: "paragraph",
        visible: true,
        order: 1,
        content: { text: "Purchase once, edit and export forever.", align: "center" },
      }
    ],
  },
  {
    slug: "payment-processing",
    title: "Payment Processing",
    type: "system",
    status: "published",
    isSystem: true,
    blocks: [
      {
        id: "block-1",
        type: "heading",
        visible: true,
        order: 0,
        content: { text: "Processing Payment", level: 2, align: "center" },
      }
    ],
  },
  {
    slug: "payment-success",
    title: "Payment Success",
    type: "system",
    status: "published",
    isSystem: true,
    blocks: [
      {
        id: "block-1",
        type: "heading",
        visible: true,
        order: 0,
        content: { text: "Payment Successful", level: 1, align: "center" },
      },
      {
        id: "block-2",
        type: "paragraph",
        visible: true,
        order: 1,
        content: { text: "Premium Template Unlocked", align: "center" },
      }
    ],
  }
];

export async function seedPaymentPages() {
  for (const page of PAYMENT_PAGES) {
    const existing = await prisma.page.findUnique({ where: { slug: page.slug as string } });
    if (!existing) {
      await prisma.page.create({
        data: {
          slug: page.slug as string,
          title: page.title || "System Page",
          content: JSON.stringify(page.blocks || []),
          status: 'PUBLISHED',
        }
      });
      console.log(`Seeded system page: ${page.slug}`);
    }
  }
}
