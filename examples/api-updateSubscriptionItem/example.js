import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const item = await paycadoo.subscriptions.items.setEndsAt(
  "4a6b8c0d-3e5f-4a7b-9c1d-7e9f0a2b4c6d",
  "2027-02-01T00:00:00Z",
);

console.log(item?.id ?? "No such item");
