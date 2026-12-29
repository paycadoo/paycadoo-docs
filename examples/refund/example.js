import { createPaycadooClient, PaycadooHttpError } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// Run: node example.js <order id>
const order = await paycadoo.orders.get(process.argv[2]);
const payment = order?.payments.find(({ status }) => status === "PAID");

if (payment === undefined) {
  console.log("This order has no paid payment.");
} else {
  try {
    const refund = await paycadoo.payments.refund({
      paymentId: payment.id,
      amount: 5_000, // 50.00 PLN in grosze
      reason: "Returned item",
    });
    console.log(`Refund ${refund.refundId}: ${refund.status}`);
  } catch (error) {
    if (!(error instanceof PaycadooHttpError) || error.status >= 500) throw error;
    console.log(`Refund refused: ${error.code}`);
  }
}
