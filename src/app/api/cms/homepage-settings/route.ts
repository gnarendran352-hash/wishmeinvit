import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: "homepageSettings" } });
    return NextResponse.json(setting?.value ?? null);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const setting = await prisma.systemSetting.upsert({
      where: { key: "homepageSettings" },
      update: { value: body },
      create: { key: "homepageSettings", value: body },
    });
    return NextResponse.json(setting.value);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
