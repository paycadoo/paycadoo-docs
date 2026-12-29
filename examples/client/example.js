import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({
  apiKey: process.env.PAYCADOO_API_KEY,
  timeoutMs: 5_000, // one attempt
  totalTimeoutMs: 15_000, // the whole call with its repeats
});

// No order has this id, so a working key gives null. A wrong key throws an error.
const order = await paycadoo.orders.get("00000000-0000-0000-0000-000000000000");

if (order === null) console.log("The key works.");
