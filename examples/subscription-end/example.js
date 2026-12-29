import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// Run: node example.js <your id of the item>
const active = await paycadoo.subscriptions.items.findActive({ externalId: process.argv[2] });
const inThirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
const item = active && (await paycadoo.subscriptions.items.setEndsAt(active.id, inThirtyDays));

if (item === null) {
  console.log("There is no active item.");
} else {
  console.log(`Item ${item.id} ends at ${item.endsAt}`);
}
