import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const ended = await paycadoo.subscriptions.items.end(
  { externalId: "device-17" },
  "2027-02-01T00:00:00Z",
);

console.log(`Ended: ${ended}`);
