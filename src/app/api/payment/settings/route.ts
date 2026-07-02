import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: "paymentSettings" } });
    const value = setting?.value ? { ...(setting.value as any) } : null;
    return NextResponse.json(value);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const setting = await prisma.systemSetting.upsert({
      where: { key: "paymentSettings" },
      update: { value: body },
      create: { key: "paymentSettings", value: body },
    });
    return NextResponse.json(setting.value);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
