import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const stats = await getDashboardStats();
    const logs = await getAdminLogs(20);
    const topTemplates = await getTopTemplates(10);
    return NextResponse.json({ stats, logs, topTemplates });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

async function getDashboardStats() {
  const [
    totalUsers,
    totalTemplates,
    totalInvitations,
    totalOrders,
    totalRevenue,
    recentOrders,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.template.count(),
    prisma.invitation.count(),
    prisma.order.count(),
    prisma.order.aggregate({ _sum: { amount: true } }),
    prisma.order.findMany({ take: 5, orderBy: { createdAt: "desc" } }),
  ]);

  return {
    totalUsers,
    totalTemplates,
    totalInvitations,
    totalOrders,
    totalRevenue: totalRevenue._sum.amount ?? 0,
    recentOrders,
  };
}

async function getAdminLogs(limit: number) {
  const logs = await prisma.analyticsEvent.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
  });
  return logs;
}

async function getTopTemplates(limit: number) {
  const templates = await prisma.template.findMany({
    take: limit,
    orderBy: { downloads: "desc" },
    include: { category: true },
  });
  return templates.map(t => ({
    ...t,
    category: t.category?.name ?? null,
  }));
}
