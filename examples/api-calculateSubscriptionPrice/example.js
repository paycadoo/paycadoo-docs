import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { sum } = await paycadoo.subscriptions.calculatePrice({
  interval: "MONTHLY",
  startDate: "2027-01-15T00:00:00Z",
  billingDate: "2027-02-01T00:00:00Z",
  paymentInAdvance: false,
  items: [{ id: "terminal", price: 4_900 }],
});

console.log(`To pay: ${sum}`);
