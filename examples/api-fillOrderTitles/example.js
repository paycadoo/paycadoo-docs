import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const changed = await paycadoo.orders.fillEmptyTitles([
  { id: "7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10", title: "Order from shop.example" },
]);

console.log(`Changed: ${changed}`);
