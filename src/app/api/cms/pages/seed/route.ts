import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PublishStatus } from "@prisma/client";

export async function POST() {
  try {
    const defaults: { title: string; slug: string; content: string; status: PublishStatus }[] = [
      { title: "Home", slug: "home", content: "<h1>Welcome</h1>", status: "PUBLISHED" },
      { title: "About Us", slug: "about-us", content: "<h1>About Us</h1>", status: "PUBLISHED" },
      { title: "Contact", slug: "contact", content: "<h1>Contact</h1>", status: "PUBLISHED" },
    ];

    for (const page of defaults) {
      await prisma.page.upsert({
        where: { slug: page.slug },
        update: page,
        create: page,
      });
    }

    return NextResponse.json({ success: true, count: defaults.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
