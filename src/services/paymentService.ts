/**
 * paymentService.ts
 * 
 * Simulates a payment gateway process.
 * In the future, this can be swapped with Stripe, Razorpay, or Cashfree.
 */

export const processPayment = async (): Promise<{ success: boolean; message?: string }> => {
  return new Promise((resolve) => {
    // Simulate a 3-second payment processing delay
    setTimeout(() => {
      resolve({ success: true, message: "Payment Successful! Premium template unlocked." });
    }, 3000);
  });
};
