import { randomUUID } from "node:crypto";
import { createPaycadooClient, PaycadooError, PaycadooHttpError } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// Run: node example.js <order id>
const orderId = process.argv[2];

try {
  const { paymentId, payment } = await paycadoo.payments.create(
    {
      orderId,
      paymentMethodId: "pay_by_link_blik",
      ip: "203.0.113.10",
      userAgentHeader: "Mozilla/5.0",
      acceptHeader: "text/html",
    },
    { idempotencyKey: randomUUID() },
  );
  console.log(`Payment ${paymentId}: ${payment.status}`);
} catch (error) {
  if (!(error instanceof PaycadooError)) throw error;

  // Only a 4xx other than 409, on the first attempt, says that no payment was started.
  const refused =
    error instanceof PaycadooHttpError &&
    error.status < 500 &&
    error.status !== 409 &&
    error.attempts === 1 &&
    error.paymentId === undefined;

  if (refused) {
    console.log(`Refused: ${error.code}`);
  } else {
    // A payment may exist, also after 409 ORDER_INVALID_STATUS. The order knows.
    const order = await paycadoo.orders.get(orderId);
    if (order?.status === "PAID") {
      console.log("The order is paid.");
    } else if (order?.payments.some(({ status }) => status === "PENDING")) {
      console.log("A payment is still open. Wait for the notification.");
    } else {
      console.log(`No payment is open. Order status: ${order?.status}`);
    }
  }
}
