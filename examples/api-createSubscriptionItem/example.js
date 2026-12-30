import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const item = await paycadoo.subscriptions.items.insert({
  subscriptionId: "9d8c7b6a-5f4e-4d3c-9b2a-1f0e9d8c7b6a",
  productId: "3e5f7a9b-2c4d-4e6f-8a1b-5c7d9e0f1a2b",
  externalProductId: "terminal",
  externalId: "device-17", // your own id of what you bill for
  name: "Terminal",
  details: {},
  startsAt: "2027-01-15T00:00:00Z",
  prices: [{ price: 4_900, qty: 1 }],
});

console.log(item.id);
