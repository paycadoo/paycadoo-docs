import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// Run: node example.js <order id>
const order = await paycadoo.orders.get(process.argv[2]);

if (order === null) {
  console.log("There is no such order.");
} else if (order.status === "PAID") {
  console.log(`Paid: ${order.paidAmount} ${order.currency}`);
} else {
  console.log(`Status: ${order.status}, left to pay: ${order.remainingAmount} ${order.currency}`);
}
