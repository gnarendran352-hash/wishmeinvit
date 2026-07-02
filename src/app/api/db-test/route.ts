import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // Attempt a basic query to verify connection
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ success: true, message: "Prisma connected to MySQL successfully!" });
  } catch (error: any) {
    console.error("Database connection failed:", error);
    return NextResponse.json(
      { success: false, error: "Database connection failed", details: error.message },
      { status: 500 }
    );
  }
}
