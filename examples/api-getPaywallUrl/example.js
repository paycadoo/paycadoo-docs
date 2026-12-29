import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const url = await paycadoo.orders.paywallUrl("7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10");

console.log(url);
