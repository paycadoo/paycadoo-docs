import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const voucher = await paycadoo.vouchers.generateOne({
  groupId: "5b7c9d1e-4f6a-4b8c-8d2e-8f0a1b3c5d7e",
  startBalance: 10_000, // 100.00 in the currency of the campaign
});

console.log(voucher.code);
