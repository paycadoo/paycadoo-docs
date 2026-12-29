import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const product = await paycadoo.products.get("3e5f7a9b-2c4d-4e6f-8a1b-5c7d9e0f1a2b");

console.log(product?.name ?? "No such product");
