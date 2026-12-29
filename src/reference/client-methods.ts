/**
 * Methods of the clients behind each operation. The names are the same in JavaScript
 * and PHP; only the notation differs.
 */
export const clientMethods: Record<string, string[]> = {
  createOrder: ["orders.create"],
  getOrder: ["orders.get"],
  listInvoiceOrders: ["orders.listForInvoice"],
  fillOrderTitles: ["orders.fillEmptyTitles"],
  getPaywallUrl: ["orders.paywallUrl"],
  startPayment: ["payments.create"],
  createManualPayment: ["payments.createManual"],
  getPayment: ["payments.get"],
  refundPayment: ["payments.refund"],
  listProducts: ["products.list"],
  getProduct: ["products.get"],
  createSubscription: ["subscriptions.create"],
  getSubscription: ["subscriptions.get"],
  calculateSubscriptionPrice: ["subscriptions.calculatePrice"],
  createSubscriptionItem: ["subscriptions.items.insert"],
  listSubscriptionItems: [
    "subscriptions.items.list",
    "subscriptions.items.findActive",
    "subscriptions.items.findScheduled",
  ],
  endSubscriptionItems: ["subscriptions.items.end"],
  updateSubscriptionItem: ["subscriptions.items.setEndsAt"],
  createVoucher: ["vouchers.generateOne"],
};

export const jsCall = (method: string) => `paycadoo.${method}()`;
export const phpCall = (method: string) => `$paycadoo->${method.replaceAll(".", "->")}()`;
