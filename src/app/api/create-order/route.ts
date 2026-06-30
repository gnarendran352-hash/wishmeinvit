import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { amount, templateId, customerPhone, customerEmail, customerName } = await req.json();

    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;
    const env = process.env.CASHFREE_ENVIRONMENT || "sandbox"; // 'sandbox' or 'production'

    if (!appId || !secretKey) {
      // Fallback for demo purposes if keys aren't set
      console.warn("Cashfree keys missing, falling back to mock.");
      const crypto = require("crypto");
      return NextResponse.json({
        success: true,
        order_id: `mock_order_${Date.now()}`,
        payment_session_id: `mock_session_${crypto.randomBytes(8).toString("hex")}`,
        environment: "sandbox"
      });
    }

    const endpoint = env === "production" 
      ? "https://api.cashfree.com/pg/orders" 
      : "https://sandbox.cashfree.com/pg/orders";

    const orderId = `order_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    const payload = {
      order_id: orderId,
      order_amount: amount,
      order_currency: "INR",
      customer_details: {
        customer_id: `cust_${Date.now()}`,
        customer_name: customerName || "Guest User",
        customer_email: customerEmail || "guest@example.com",
        customer_phone: customerPhone || "9999999999"
      },
      order_meta: {
        return_url: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/payment-success?order_id={order_id}`,
      }
    };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "x-api-version": "2023-08-01",
        "x-client-id": appId,
        "x-client-secret": secretKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to create Cashfree order");
    }

    return NextResponse.json({
      success: true,
      order_id: data.order_id,
      payment_session_id: data.payment_session_id,
      environment: env
    });

  } catch (error: any) {
    console.error("Order creation error:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
