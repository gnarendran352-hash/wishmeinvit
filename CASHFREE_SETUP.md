# WISH ME INVITES — Cashfree Real Payment Setup Guide

## Current State (Demo Mode)
The platform currently runs in **DEMO MODE**:
- Clicking "Unlock for ₹X" immediately marks the template as PAID in Firestore
- No real money is charged
- No Cashfree API keys are needed
- Works fully with the static Firebase Hosting export

---

## When to Switch to Real Payments

### Step 1: Get Cashfree API Keys
1. Go to [Cashfree Dashboard](https://merchant.cashfree.com)
2. Create an account and complete KYC
3. Go to **Developers → API Keys**
4. Copy your **App ID** and **Secret Key** (sandbox first, then production)

### Step 2: Set Up Firebase Cloud Functions
Since this project uses `next export` (static HTML), API routes don't work.
Payment order creation MUST happen server-side to keep the Secret Key hidden.

```bash
# Initialize Firebase Functions
firebase init functions --project wedding-i
```

Copy the route handlers from `firebase-functions/payment/` to your Functions.

### Step 3: Configure Environment
In Firebase Functions, set secrets:
```bash
firebase functions:secrets:set CASHFREE_APP_ID_SANDBOX
firebase functions:secrets:set CASHFREE_SECRET_KEY_SANDBOX
```

### Step 4: Update PaymentModal.tsx
In `src/components/PaymentModal.tsx`, replace the DEMO MODE block with:
```typescript
// 1. Call Firebase Function to create order
const fn = httpsCallable(functions, "createCashfreeOrder");
const result = await fn({ templateId, price, userId: user.uid });
const { paymentSessionId } = result.data as { paymentSessionId: string };

// 2. Load Cashfree SDK from CDN
const script = document.createElement("script");
script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
document.head.appendChild(script);
await new Promise((r) => { script.onload = r; });

// 3. Open Cashfree checkout
const cashfree = (window as any).Cashfree({ mode: "sandbox" }); // or "production"
await cashfree.checkout({ paymentSessionId, redirectTarget: "_modal" });

// 4. Verify via Firebase Function and update Firestore
```

### Step 5: Webhook (Production Only)
Cashfree calls your webhook URL after payment. Set it in Cashfree Dashboard:
```
https://us-central1-wedding-i.cloudfunctions.net/cashfreeWebhook
```

Use the `firebase-functions/payment/webhook/route.ts` as the Cloud Function handler.

---

## File Reference

| File | Purpose |
|------|---------|
| `firebase-functions/payment/create-order/route.ts` | Cloud Function: create Cashfree order |
| `firebase-functions/payment/webhook/route.ts` | Cloud Function: HMAC-verified webhook |
| `firebase-functions/payment/verify/route.ts` | Cloud Function: verify payment status |
| `src/components/PaymentModal.tsx` | Frontend payment UI |
| `src/lib/cashfree.ts` | Cashfree client utilities |
| `src/lib/watermark.ts` | Watermark injection for exports |

---

## Security Rules (add to Firestore)
```javascript
match /orders/{orderId} {
  // Users can only read their own orders
  allow read: if request.auth != null && 
               request.auth.uid == resource.data.userId;
  // Writing is done by Cloud Functions only (admin SDK)
  allow write: if false;
}
```
