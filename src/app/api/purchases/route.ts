import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const purchases = await prisma.purchase.findMany({
      include: { user: true, order: true, template: true },
      orderBy: { purchasedAt: "desc" },
    });
    return NextResponse.json(purchases);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      userId,
      templateId,
      amount,
      currency = "INR",
      paymentMethod = "demo_cashfree",
      isDemo = true,
      cfOrderId,
      orderNumber,
      downloadCount = 0,
    } = body;

    if (!userId || !templateId) {
      return NextResponse.json({ error: "userId and templateId are required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const template = await prisma.template.findUnique({ where: { id: templateId } });
    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const generatedOrderNumber =
      typeof orderNumber === "string" && orderNumber.trim().length > 0
        ? orderNumber
        : `WMI_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    const generatedCfOrderId =
      typeof cfOrderId === "string" && cfOrderId.trim().length > 0
        ? cfOrderId
        : `cf_${Date.now()}`;

    const order = await prisma.order.create({
      data: {
        orderNumber: generatedOrderNumber,
        userId: user.id,
        templateId: template.id,
        amount: typeof amount === "number" ? amount : 0,
        currency: currency === "USD" ? "USD" : "INR",
        paymentStatus: "SUCCESS",
        cashfreeOrderId: generatedCfOrderId,
      },
    });

    const purchase = await prisma.purchase.create({
      data: {
        userId: user.id,
        orderId: order.id,
        templateId: template.id,
        downloadCount: typeof downloadCount === "number" ? downloadCount : 0,
      },
      include: { user: true, order: true, template: true },
    });

    return NextResponse.json({ order, purchase });
  } catch (e: any) {
    console.error("Purchase creation error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
