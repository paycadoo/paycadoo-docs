import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// Run: node example.js <campaign id>
const voucher = await paycadoo.vouchers.generateOne({
  groupId: process.argv[2],
  startBalance: 10_000, // 100.00 in the currency of the campaign
});

console.log(`Code: ${voucher.code}`);
console.log(`Balance: ${voucher.startBalance} ${voucher.currency}`);
console.log(`Valid until: ${voucher.endsAt ?? "no end date"}`);
