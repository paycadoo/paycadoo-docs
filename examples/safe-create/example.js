import { createPaycadooClient, PaycadooError, PaycadooHttpError } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

const input = {
  merchantId: `shop-${Date.now()}`, // the order number in your shop: every repeat sends the same one
  title: "Order from shop.example",
  price: 12_900,
  currency: "PLN",
  items: [{ name: "Running shoes", price: 12_900, qty: 1 }],
  customer: {
    id: "customer-1",
    email: "buyer@example.com",
    firstName: "Anna",
    lastName: "Nowak",
  },
};

async function createOrder(attempt = 1) {
  try {
    return await paycadoo.orders.create(input);
  } catch (error) {
    if (!(error instanceof PaycadooError)) throw error;

    if (error instanceof PaycadooHttpError && error.code === "ORDER_ALREADY_EXISTS") {
      // An earlier attempt created the order, only its answer was lost.
      const orders = await paycadoo.orders.listForInvoice(input.merchantId);
      const order = orders.find(({ merchantId }) => merchantId === input.merchantId);
      if (order === undefined) throw error;
      return { orderId: order.id, paywallUrl: await paycadoo.orders.paywallUrl(order.id) };
    }

    const unknown = !(error instanceof PaycadooHttpError) || error.status >= 500;
    if (unknown && attempt < 3) return createOrder(attempt + 1);
    throw error;
  }
}

const { orderId, paywallUrl } = await createOrder();
console.log(`Order: ${orderId}`);
console.log(`Payment page: ${paywallUrl}`);
