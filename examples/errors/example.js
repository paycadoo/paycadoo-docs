import { createPaycadooClient, PaycadooError, PaycadooHttpError } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

try {
  const { paywallUrl } = await paycadoo.orders.create({
    merchantId: "shop-1001",
    title: "Order 1001",
    price: 12_900,
    currency: "PLN",
    items: [{ name: "Running shoes", price: 12_900, qty: 1 }],
    customer: {
      id: "customer-1",
      email: "buyer@example.com",
      firstName: "Anna",
      lastName: "Nowak",
    },
  });
  console.log(`Payment page: ${paywallUrl}`);
} catch (error) {
  if (!(error instanceof PaycadooError)) throw error;

  if (!(error instanceof PaycadooHttpError) || error.status >= 500) {
    // Time limit, lost connection or 5xx: the order may exist.
    console.log(`Result unknown: ${error.message}`);
  } else if (error.code === "ORDER_ALREADY_EXISTS") {
    console.log("This number already has an order.");
  } else {
    console.log(`Refused: ${error.status} ${error.code}, request ${error.requestId}`);
    if (error.details) console.log(error.details); // the fields of a VALIDATION_ERROR
  }
}
