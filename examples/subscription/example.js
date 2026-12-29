import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const [product] = await paycadoo.products.list({ externalIds: ["terminal"] });

if (product === undefined) {
  console.log("Add the product in the panel first.");
} else {
  const now = Date.now();
  const inThirtyDays = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();

  const { id } = await paycadoo.subscriptions.create({
    title: "Terminal rental",
    customer: {
      id: "customer-1",
      email: "buyer@example.com",
      firstName: "Anna",
      lastName: "Nowak",
    },
    interval: "MONTHLY",
    firstBillingDate: inThirtyDays,
    paymentMethod: "card",
    paymentInAdvance: false,
    webhookUrl: "https://shop.example/webhooks/paycadoo",
  });
  console.log(`Subscription: ${id}`);

  const item = await paycadoo.subscriptions.items.insert({
    subscriptionId: id,
    productId: product.id,
    externalProductId: "terminal",
    externalId: "device-17", // your own id of what you bill for
    name: "Terminal",
    details: {},
    startsAt: new Date(now).toISOString(),
    prices: [{ price: 4_900, qty: 1 }],
  });
  console.log(`Item: ${item.id}`);
}
