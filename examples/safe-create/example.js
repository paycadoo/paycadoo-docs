import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { orderId, paywallUrl, reused, order } = await paycadoo.orders.createIdempotent({
  merchantId: `shop-${Date.now()}`, // the order number in your shop: every repeat sends the same one
  title: "Order from shop.example",
  price: 12_900,
  currency: "PLN",
  items: [{ name: "Running shoes", price: 12_900, qty: 1 }],
  customer: {
    id: "customer-1",
    email: "buyer@example.com",
    firstName: "Anna",
    lastName: "Nowak",
  },
});

console.log(`Order: ${orderId}`);
if (reused) console.log(`The order was already there, status: ${order.status}`);

if (paywallUrl === null) {
  // Paid or closed. Check the status and the payments before you create another order.
  console.log("The order takes no more payments.");
} else {
  console.log(`Payment page: ${paywallUrl}`);
}
