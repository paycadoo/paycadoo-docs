import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const products = await paycadoo.products.list({
  externalIds: ["terminal", "sim-card"],
  sortBy: "name",
});

console.log(`Products: ${products.length}`);
