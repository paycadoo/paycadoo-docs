import { randomUUID } from "node:crypto";
import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// One key for one attempt to pay. Save it before you send the request.
const idempotencyKey = randomUUID();

// Run: node example.js <order id>
const { paymentId, redirectUrl, rejectReason, payment } = await paycadoo.payments.create(
  {
    orderId: process.argv[2],
    paymentMethodId: "pay_by_link_blik",
    ip: "203.0.113.10", // the buyer's address and browser headers, not your server's
    userAgentHeader: "Mozilla/5.0",
    acceptHeader: "text/html",
  },
  { idempotencyKey },
);

if (payment.status === "REJECTED") {
  console.log(`Payment ${paymentId} was rejected: ${rejectReason}`);
} else if (redirectUrl !== null) {
  console.log(`Redirect the buyer to: ${redirectUrl}`);
} else {
  console.log(`Payment ${paymentId}: ${payment.status}. Wait for the notification.`);
}
