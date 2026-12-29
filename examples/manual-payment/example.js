import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// Run: node example.js <order id>
const { paymentId } = await paycadoo.payments.createManual({
  orderId: process.argv[2],
  paymentMethodId: "bank_transfer",
  externalId: "statement-2027-01-15", // your own reference, for example a line of the statement
});

console.log(`Payment recorded: ${paymentId}`);
