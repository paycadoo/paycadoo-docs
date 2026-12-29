import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const { id } = await paycadoo.subscriptions.create({
  title: "Terminal rental",
  customer: {
    id: "customer-1",
    email: "buyer@example.com",
    firstName: "Anna",
    lastName: "Nowak",
  },
  interval: "MONTHLY",
  firstBillingDate: "2027-02-01T00:00:00Z",
  paymentMethod: "card",
  paymentInAdvance: false,
  webhookUrl: "https://shop.example/webhooks/paycadoo",
});

console.log(id);
