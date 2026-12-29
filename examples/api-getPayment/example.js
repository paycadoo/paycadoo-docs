import { createPaycadooClient } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const payment = await paycadoo.payments.get("c2a4d8e6-1b3f-4a5c-8d7e-9f0a1b2c3d4e");

console.log(payment?.status ?? "No such payment");
