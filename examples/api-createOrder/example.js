import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { orderId, paywallUrl } = await paycadoo.orders.create({
  merchantId: "shop-1001", // the order number in your shop
  title: "Order from shop.example",
  price: 12_900, // 129.00 PLN in grosze
  currency: "PLN",
  customer: {
    id: "customer-1",
    email: "buyer@example.com",
    firstName: "Anna",
    lastName: "Nowak",
  },
  returnUrl: "https://shop.example/thank-you",
  webhookUrl: "https://shop.example/webhooks/paycadoo",
});

console.log(orderId, paywallUrl);
