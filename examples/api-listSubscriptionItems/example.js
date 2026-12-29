import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const items = await paycadoo.subscriptions.items.list({ externalId: "device-17" });

console.log(`Items: ${items.length}`);
