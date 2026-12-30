import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { refundId, status } = await paycadoo.payments.refund({
  paymentId: "c2a4d8e6-1b3f-4a5c-8d7e-9f0a1b2c3d4e",
  amount: 5_000, // 50.00 PLN in grosze
  reason: "Returned item",
});

console.log(refundId, status);
