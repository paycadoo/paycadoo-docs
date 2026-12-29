import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const subscription = await paycadoo.subscriptions.get("9d8c7b6a-5f4e-4d3c-9b2a-1f0e9d8c7b6a");

console.log(subscription?.id ?? "No such subscription");
