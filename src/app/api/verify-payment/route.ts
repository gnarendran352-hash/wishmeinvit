import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { order_id } = await req.json();

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    const env = process.env.CASHFREE_ENVIRONMENT || "sandbox"; // 'sandbox' or 'production'

    if (!appId || !secretKey) {
      console.warn("Cashfree keys missing, falling back to mock verification.");
      return NextResponse.json({
        success: true,
        message: "Mock Payment verified successfully",
        order_id
      });
    }

    const endpoint = env === "production" 
      ? `https://api.cashfree.com/pg/orders/${order_id}` 
      : `https://sandbox.cashfree.com/pg/orders/${order_id}`;

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        "x-api-version": "2023-08-01",
        "x-client-id": appId,
        "x-client-secret": secretKey,
        "Content-Type": "application/json"
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch Cashfree order status");
    }

    if (data.order_status === "PAID") {
      return NextResponse.json({
        success: true,
        message: "Payment verified successfully",
        order_id,
        details: data
      });
    } else {
      return NextResponse.json({
        success: false,
        message: `Payment status is ${data.order_status}`,
        order_id,
        details: data
      }, { status: 400 });
    }

  } catch (error: any) {
    console.error("Payment verification error:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
