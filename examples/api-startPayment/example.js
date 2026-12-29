import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { paymentId, redirectUrl, rejectReason } = await paycadoo.payments.create(
  {
    orderId: "7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10",
    paymentMethodId: "pay_by_link_blik",
    ip: "203.0.113.10", // the buyer's, not your server's
    userAgentHeader: "Mozilla/5.0",
    acceptHeader: "text/html",
  },
  { idempotencyKey: "shop-1001-attempt-1" }, // a new key for each attempt to pay
);

console.log(paymentId, redirectUrl ?? rejectReason ?? "Wait for the notification.");
