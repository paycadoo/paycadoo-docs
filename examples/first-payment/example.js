import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { orderId, paywallUrl } = await paycadoo.orders.create({
  merchantId: `shop-${Date.now()}`, // the order number in your shop, always a new one
  title: "Order from shop.example",
  price: 12_900, // 129.00 PLN in grosze
  currency: "PLN",
  items: [{ name: "Running shoes", price: 12_900, qty: 1 }],
  customer: {
    id: "customer-1",
    email: "buyer@example.com",
    firstName: "Anna",
    lastName: "Nowak",
  },
  returnUrl: "https://shop.example/thank-you",
  webhookUrl: "https://shop.example/webhooks/paycadoo",
});

// Save orderId with your order, then redirect the buyer to paywallUrl.
console.log(`Order: ${orderId}`);
console.log(`Payment page: ${paywallUrl}`);
