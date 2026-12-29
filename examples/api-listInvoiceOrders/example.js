import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const orders = await paycadoo.orders.listForInvoice("invoice-2027-01", {
  onlyWithPayments: true,
});

console.log(`Orders: ${orders.length}`);
