import { DatabaseSync } from "node:sqlite";
import express from "express";
import { createPaycadooClient, createWebhookVerifier } from "@paycadoo/client";

const paycadoo = createPaycadooClient({ apiKey: process.env.PAYCADOO_API_KEY });

// With an empty secret real notifications would be refused, and anyone could sign a false one.
const secret = process.env.PAYCADOO_WEBHOOK_SECRET;
if (!secret) throw new Error("Set PAYCADOO_WEBHOOK_SECRET");
const webhooks = createWebhookVerifier({ secret });

// SQLite makes the example run without a server. Use the database of your shop here.
const db = new DatabaseSync("shop.db");
db.exec("CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, status TEXT, paid INTEGER, refunded INTEGER)");
db.exec("CREATE TABLE IF NOT EXISTS events (key TEXT PRIMARY KEY)");
db.exec("CREATE TABLE IF NOT EXISTS shipments (order_id TEXT)");

const app = express();
app.set("env", "production"); // no stack traces in responses

app.post(
  "/webhooks/paycadoo",
  express.text({ type: "application/json", limit: "1mb" }),
  async (request, response) => {
    try {
      // 1. Check the signature. Another delivery would not repair a refused notification.
      const result = webhooks.parse(request.body);
      if (!result.ok) {
        console.error(`Notification refused: ${result.reason}`);
        return response.sendStatus(200);
      }

      // 2. Read the order: the signature does not cover the whole notification.
      const order = await paycadoo.orders.get(result.event.order.id);
      if (order === null) throw new Error("The order is not in this project");

      // 3. Save everything in one transaction.
      saveOrder(order);
    } catch (error) {
      console.error(error);
      return response.sendStatus(500); // Paycadoo sends the notification again
    }

    // 4. Only now confirm.
    response.sendStatus(200);
  },
);

function saveOrder({ id, status, paidAmount, refundedAmount }) {
  db.exec("BEGIN IMMEDIATE");
  try {
    // Always copy the status and the amounts: a partial refund does not change the status.
    db.prepare("INSERT OR REPLACE INTO orders VALUES (?, ?, ?, ?)").run(id, status, paidAmount, refundedAmount);

    // The key comes from the order you have read, not from the notification.
    const { changes } = db.prepare("INSERT OR IGNORE INTO events VALUES (?)").run(`${id}:${status}`);
    if (Number(changes) === 1 && status === "PAID") {
      // A new key: do the work that must happen only once.
      db.prepare("INSERT INTO shipments VALUES (?)").run(id);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

app.listen(process.env.PORT ?? 3000);
