import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { API_KEY, startMockApi } from "./support/mock-api.mjs";
import { listOperations, loadSpec, root } from "./support/openapi.mjs";
import { prepareExample, runExample, skipReason } from "./support/run-example.mjs";

const SECRET = "example-webhook-secret";
const UNKNOWN_ID = "11111111-2222-4333-8444-555555555555";

/** The API writes the order, which later reaches `status`, but its answer never arrives. */
const createdButLost = (status = "CREATED") => (_request, usual, { orders }) => {
  const { body } = usual();
  orders.get(body.orderId).status = status;
  return null;
};

/**
 * What each example has to do. `operations` are the requests in order, `output` what it prints.
 * `before` prepares the stand-in and returns the arguments of the example.
 */
const SCENARIOS = {
  client: [{ operations: ["getOrder"], output: /key works/i }],

  "first-payment": [
    {
      operations: ["createOrder"],
      output: /https:\/\/paywall\.example\//,
      check: ([{ body }]) => {
        assert.equal(body.price, body.items.reduce((sum, { price, qty }) => sum + price * qty, 0));
        assert.ok(body.merchantId && body.returnUrl && body.webhookUrl);
      },
    },
  ],

  "check-order": [
    {
      name: "paid",
      before: (api) => [api.addOrder({ status: "PAID" }).id],
      operations: ["getOrder"],
      output: /paid/i,
    },
    { name: "missing", before: () => [UNKNOWN_ID], operations: ["getOrder"], output: /no such order/i },
  ],

  "direct-payment": [
    {
      name: "redirect",
      before: (api) => [api.addOrder().id],
      operations: ["startPayment"],
      output: /https:\/\/bank\.example\/pay/,
      check: ([{ headers }]) => assert.ok(headers["idempotency-key"]),
    },
    {
      name: "rejected",
      before: (api) => [api.addOrder().id],
      answers: {
        startPayment: (_request, usual) => {
          const { status, body } = usual();
          return {
            status,
            body: { ...body, status: "REJECTED", redirectUrl: null, rejectReason: "UNKNOWN" },
          };
        },
      },
      operations: ["startPayment"],
      output: /rejected: UNKNOWN/i,
    },
    {
      name: "nowhere to redirect",
      before: (api) => [api.addOrder().id],
      answers: {
        startPayment: (_request, usual) => {
          const { status, body } = usual();
          return { status, body: { ...body, redirectUrl: null } };
        },
      },
      operations: ["startPayment"],
      output: /wait/i,
    },
    {
      name: "lost connection",
      before: (api) => [api.addOrder().id],
      answers: {
        startPayment: ({ attempt }, usual) => (attempt === 1 ? null : usual()),
      },
      operations: ["startPayment", "startPayment"],
      output: /https:\/\/bank\.example\/pay/,
      check: ([first, second]) =>
        assert.equal(first.headers["idempotency-key"], second.headers["idempotency-key"]),
    },
  ],

  "payment-errors": [
    {
      name: "success",
      before: (api) => [api.addOrder().id],
      operations: ["startPayment"],
      output: /payment .*: PENDING/i,
      check: ([{ headers }]) => assert.ok(headers["idempotency-key"]),
    },
    {
      name: "refused at once",
      before: (api) => [api.addOrder().id],
      answers: { startPayment: (_r, _u, { failure }) => failure(400, "PAYMENT_METHOD_INVALID") },
      operations: ["startPayment"],
      output: /refused: PAYMENT_METHOD_INVALID/i,
    },
    {
      name: "the order was paid by the lost attempt",
      before: (api) => [api.addOrder({ status: "PAID", payments: [{ status: "PAID" }] }).id],
      answers: {
        startPayment: ({ attempt }, _u, { failure }) =>
          attempt === 1 ? null : failure(409, "ORDER_INVALID_STATUS"),
      },
      operations: ["startPayment", "startPayment", "getOrder"],
      output: /the order is paid/i,
    },
    {
      name: "another payment is open",
      before: (api) => [api.addOrder({ status: "PENDING", payments: [{ status: "PENDING" }] }).id],
      answers: { startPayment: (_r, _u, { failure }) => failure(409, "PAYMENT_IN_PROGRESS") },
      operations: ["startPayment", "getOrder"],
      output: /still open/i,
    },
    {
      name: "nothing reached the API",
      before: (api) => [api.addOrder().id],
      answers: { startPayment: () => null },
      operations: ["startPayment", "startPayment", "startPayment", "getOrder"],
      output: /no payment is open/i,
    },
  ],

  refund: [
    {
      name: "accepted",
      before: (api) => [api.addOrder({ status: "PAID", payments: [{ status: "PAID" }] }).id],
      operations: ["getOrder", "refundPayment"],
      output: /PENDING|ACCEPTED/,
    },
    {
      name: "refused",
      before: (api) => [api.addOrder({ status: "PAID", payments: [{ status: "PAID" }] }).id],
      answers: { refundPayment: (_r, _u, { failure }) => failure(409, "REFUND_IN_PROGRESS") },
      operations: ["getOrder", "refundPayment"],
      output: /REFUND_IN_PROGRESS/,
    },
    {
      name: "nothing paid",
      before: (api) => [api.addOrder().id],
      operations: ["getOrder"],
      output: /no paid payment/i,
    },
  ],

  "manual-payment": [
    {
      before: (api) => [api.addOrder().id],
      operations: ["createManualPayment"],
      output: /7b0f1a52-/,
    },
  ],

  subscription: [
    {
      answers: {
        listProducts: () => ({
          status: 200,
          body: {
            data: [
              {
                id: UNKNOWN_ID,
                externalId: "terminal",
                name: "Terminal",
                price: 4_900,
                currency: "PLN",
                imageUrl: null,
              },
            ],
          },
        }),
      },
      operations: ["listProducts", "createSubscription", "createSubscriptionItem"],
      output: /7b0f1a52-/,
      check: ([, , { body }]) => assert.equal(body.productId, UNKNOWN_ID),
    },
    { name: "no product", operations: ["listProducts"], output: /add the product/i },
  ],

  "subscription-price": [
    {
      answers: {
        calculateSubscriptionPrice: ({ body }) => ({
          status: 200,
          body: { sum: body.items.reduce((sum, { price }) => sum + price, 0), items: body.items },
        }),
      },
      operations: ["calculateSubscriptionPrice"],
      output: /7900/,
    },
  ],

  "subscription-end": [
    { name: "nothing active", before: () => ["device-17"], operations: ["listSubscriptionItems"], output: /no active/i },
    {
      name: "active",
      before: () => ["device-17"],
      answers: {
        listSubscriptionItems: () => ({ status: 200, body: { data: [subscriptionItem()] } }),
        updateSubscriptionItem: ({ body }) => ({
          status: 200,
          body: { ...subscriptionItem(), endsAt: body.endsAt },
        }),
      },
      operations: ["listSubscriptionItems", "updateSubscriptionItem"],
      output: /ends at/i,
      check: ([{ query }]) => assert.deepEqual({ ...query }, { externalId: "device-17", state: "active" }),
    },
  ],

  voucher: [
    {
      before: () => [UNKNOWN_ID],
      answers: {
        createVoucher: ({ body }) => ({
          status: 201,
          body: { id: UNKNOWN_ID, code: "GIFT-1234", startBalance: body.startBalance, currency: "PLN", endsAt: null },
        }),
      },
      operations: ["createVoucher"],
      output: /GIFT-1234/,
    },
  ],

  errors: [
    { name: "success", operations: ["createOrder"], output: /https:\/\/paywall\.example\// },
    {
      name: "known code",
      answers: { createOrder: (_r, _u, { failure }) => failure(409, "ORDER_ALREADY_EXISTS") },
      operations: ["createOrder"],
      output: /already has an order/i,
    },
    {
      name: "other refusal",
      answers: { createOrder: (_r, _u, { failure }) => failure(400, "ORDER_RETURN_URL_MISSING") },
      operations: ["createOrder"],
      output: /400 ORDER_RETURN_URL_MISSING/,
    },
    {
      name: "lost connection",
      answers: { createOrder: () => null },
      operations: ["createOrder"],
      output: /unknown/i,
    },
  ],

  "safe-create": [
    { name: "first time", operations: ["createOrder"], output: /https:\/\/paywall\.example\// },
    {
      name: "order written, answer lost",
      answers: { createOrder: createdButLost() },
      operations: ["createOrder", "listInvoiceOrders", "getPaywallUrl"],
      output: /https:\/\/paywall\.example\//,
    },
    ...["PAID", "REJECTED"].map((status) => ({
      name: `the recovered order is ${status}`,
      answers: { createOrder: createdButLost(status) },
      operations: ["createOrder", "listInvoiceOrders", "getPaywallUrl"],
      output: new RegExp(`status: ${status}`, "i"),
      check: (_requests, { output }) => assert.doesNotMatch(output, /payment page/i),
    })),
    {
      name: "request lost",
      answers: { createOrder: () => null },
      operations: ["createOrder", "listInvoiceOrders"],
      output: /paycadoo/i,
      fails: true,
    },
    {
      name: "refused",
      answers: { createOrder: (_r, _u, { failure }) => failure(400, "ORDER_RETURN_URL_MISSING") },
      operations: ["createOrder", "listInvoiceOrders"],
      output: /ORDER_RETURN_URL_MISSING/,
      fails: true,
    },
  ],
};

const subscriptionItem = () => ({
  id: UNKNOWN_ID,
  subscriptionId: UNKNOWN_ID,
  externalId: "device-17",
  externalProductId: "terminal",
  productId: UNKNOWN_ID,
  name: "Terminal",
  price: 4_900,
  qty: 1,
  details: {},
  startsAt: "2027-01-01T00:00:00Z",
  endsAt: null,
  isPaused: false,
  product: null,
  pauses: [],
});

/** The ids written in the samples of the API reference. */
const SAMPLE_ORDER = "7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10";
const SAMPLE_PAYMENT = "c2a4d8e6-1b3f-4a5c-8d7e-9f0a1b2c3d4e";

/** examples/api-<operation>/ is the sample next to the operation: it sends that one request. */
for (const { id } of listOperations(loadSpec())) {
  SCENARIOS[`api-${id}`] = [
    {
      before: (api) => {
        api.addOrder({ id: SAMPLE_ORDER, payments: [{ id: SAMPLE_PAYMENT }] });
        return [];
      },
      operations: [id],
      output: /^(?!no such)./i,
    },
  ];
}

test("every example has a scenario", () => {
  const tested = [...Object.keys(SCENARIOS), "webhook"].sort();
  assert.deepEqual(readdirSync(join(root, "examples")).sort(), tested);
});

/** The webhook example keeps its data in SQLite, and so does its test. */
const missingStorage = async (lang) => {
  if (!(await import("node:sqlite").catch(() => null))) return "this Node.js has no node:sqlite";
  if (lang === "php" && !spawnSync("php", ["-m"], { encoding: "utf8" }).stdout.includes("pdo_sqlite")) {
    return "php has no pdo_sqlite";
  }
  return false;
};

for (const lang of ["js", "php"]) {
  const skip = skipReason(lang);

  for (const [id, scenarios] of Object.entries(SCENARIOS)) {
    for (const { name, before, answers, operations, output, check, fails = false } of scenarios) {
      test(`${lang} ${id}${name ? `: ${name}` : ""}`, { skip }, async () => {
        const api = await startMockApi({ answers });
        try {
          const result = await runExample(id, lang, {
            apiUrl: api.url,
            args: before?.(api) ?? [],
            env: { PAYCADOO_API_KEY: API_KEY },
          });
          assert.deepEqual(api.problems, []);
          assert.deepEqual(api.requests.map(({ operation }) => operation), operations, result.output);
          assert.match(result.output, output);
          if (!fails) assert.doesNotMatch(result.output, /undefined|warning|notice|deprecated/i);
          assert.equal(result.code === 0, !fails, result.output);
          check?.(api.requests, result);
        } finally {
          await api.close();
        }
      });
    }
  }

  const noStorage = skip || (await missingStorage(lang));

  test(`${lang} webhook: the same key updates the amounts and does not repeat the work`, { skip: noStorage }, () =>
    withReceiver(lang, {}, async ({ api, send, saved }) => {
      const order = api.addOrder({ status: "PAID", paidAmount: 12_900 });
      const stored = { id: order.id, status: "PAID", paid: 12_900, refunded: 0 };

      assert.equal(await send(notification(order)), 200);
      assert.deepEqual(saved(), { keys: [`${order.id}:PAID`], orders: [stored], shipments: 1 });

      order.refundedAmount = 5_000;
      assert.equal(await send(notification(order)), 200);
      assert.deepEqual(saved(), {
        keys: [`${order.id}:PAID`],
        orders: [{ ...stored, refunded: 5_000 }],
        shipments: 1,
      });
    }),
  );

  test(`${lang} webhook: the key comes from the order, not from the notification`, { skip: noStorage }, () =>
    withReceiver(lang, {}, async ({ api, send, saved }) => {
      const order = api.addOrder({ status: "PAID" });

      assert.equal(await send(notification({ ...order, status: "CREATED" })), 200, "a late delivery");
      assert.equal(await send(notification(order)), 200);
      assert.deepEqual(saved().keys, [`${order.id}:PAID`]);
      assert.equal(saved().shipments, 1);
    }),
  );

  test(`${lang} webhook: a forged notification ends with 200 and nothing else`, { skip: noStorage }, () =>
    withReceiver(lang, {}, async ({ api, send, saved }) => {
      const event = notification(api.addOrder({ status: "PAID" }));

      assert.equal(await send({ ...event, order: { ...event.order, status: "REFUNDED" } }), 200);
      assert.equal(api.requests.length, 0);
      assert.deepEqual(saved(), { keys: [], orders: [], shipments: 0 });
    }),
  );

  test(`${lang} webhook: a failed read saves no key, so the next delivery works`, { skip: noStorage }, () => {
    let down = true;
    const answers = { getOrder: (_request, usual) => (down ? null : usual()) };
    return withReceiver(lang, answers, async ({ api, send, saved }) => {
      const event = notification(api.addOrder({ status: "PAID" }));

      assert.equal(await send(event), 500);
      assert.deepEqual(saved(), { keys: [], orders: [], shipments: 0 });

      down = false;
      assert.equal(await send(event), 200);
      assert.equal(saved().keys.length, 1);
      assert.equal(saved().shipments, 1);
    });
  });

  test(`${lang} webhook: a failed write takes the key back, so the next delivery works`, { skip: noStorage }, () =>
    withReceiver(lang, {}, async ({ api, send, saved, sql }) => {
      const event = notification(api.addOrder({ status: "PAID" }));
      sql("CREATE TRIGGER broken BEFORE INSERT ON shipments BEGIN SELECT RAISE(ABORT, 'broken'); END");

      assert.equal(await send(event), 500);
      assert.deepEqual(saved(), { keys: [], orders: [], shipments: 0 });

      sql("DROP TRIGGER broken");
      assert.equal(await send(event), 200);
      assert.equal(saved().keys.length, 1);
      assert.equal(saved().shipments, 1);
    }),
  );
}

/** What must never reach the sender of a notification. */
const INTERNALS = /stack trace|exception|fatal|warning|example\.(js|php)|node_modules|shop\.db/i;

const phpSkip = skipReason("php") || (await missingStorage("php"));
const jsSkip = skipReason("js") || (await missingStorage("js"));

for (const [name, setup] of [
  ["the database is unavailable", { before: blockDatabase }],
  ["the secret is empty", { secret: "" }],
]) {
  // PHP answers 200 after an error nobody caught when it displays errors, and it does by default.
  test(`php webhook: ${name}, so the answer is 500 without details`, { skip: phpSkip }, async () => {
    const receiver = await startReceiver("php", "http://127.0.0.1:9", setup);
    try {
      const response = await fetch(receiver.url, { method: "POST", body: "{}" });
      assert.equal(response.status, 500);
      assert.doesNotMatch(await response.text(), INTERNALS);
    } finally {
      await receiver.stop();
    }
  });

  // Without a server the delivery fails, so Paycadoo sends it again.
  test(`js webhook: ${name}, so the server does not start`, { skip: jsSkip }, () =>
    assert.rejects(async () => {
      const receiver = await startReceiver("js", "http://127.0.0.1:9", setup);
      await receiver.stop();
    }, /did not start/),
  );
}

test("js webhook: an unreadable request gets no stack trace", { skip: jsSkip }, () =>
  withReceiver("js", {}, async ({ url }) => {
    const headers = { "content-type": "application/json; charset=unknown" };
    const response = await fetch(url, { method: "POST", headers, body: "{}" });
    assert.ok(response.status >= 400);
    assert.doesNotMatch(await response.text(), INTERNALS);
  }),
);

const notification = ({ id, status, price, currency }) => ({
  type: "order",
  order: { id, status, price, currency, payments: [] },
  signature: createHmac("sha256", SECRET)
    .update(["order", id, status, price, currency].join("|"))
    .digest("hex"),
});

/** Runs the webhook example next to a stand-in API and gives a way to send and to look into its data. */
const withReceiver = async (lang, answers, body) => {
  const { DatabaseSync } = await import("node:sqlite");
  const api = await startMockApi({ answers });
  const receiver = await startReceiver(lang, api.url);
  const query = (run) => {
    const db = new DatabaseSync(join(receiver.project, "shop.db"));
    try {
      return run(db);
    } finally {
      db.close();
    }
  };
  try {
    await body({
      api,
      url: receiver.url,
      send: async (event) => {
        const response = await fetch(receiver.url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(event),
        });
        return response.status;
      },
      sql: (statement) => query((db) => db.exec(statement)),
      saved: () =>
        query((db) => ({
          keys: db.prepare("SELECT key FROM events").all().map(({ key }) => key),
          orders: db.prepare("SELECT * FROM orders").all().map((row) => ({ ...row })),
          shipments: db.prepare("SELECT count(*) AS count FROM shipments").get().count,
        })),
    });
    assert.deepEqual(api.problems, []);
  } finally {
    await receiver.stop();
    await api.close();
  }
};

/** A directory in the place of the database file: SQLite cannot open it. */
function blockDatabase(project) {
  mkdirSync(join(project, "shop.db"));
}

const freePort = () =>
  new Promise((resolve) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const startReceiver = async (lang, apiUrl, { secret = SECRET, before } = {}) => {
  const { project, file, remove } = prepareExample("webhook", lang, apiUrl);
  before?.(project);
  const port = await freePort();
  const [command, args] =
    lang === "js" ? ["node", [file]] : ["php", ["-d", "display_errors=1", "-S", `127.0.0.1:${port}`, file]];
  const child = spawn(command, args, {
    cwd: project,
    stdio: "ignore",
    env: {
      ...process.env,
      PORT: String(port),
      PAYCADOO_API_KEY: API_KEY,
      PAYCADOO_WEBHOOK_SECRET: secret,
    },
  });
  const url = `http://127.0.0.1:${port}/webhooks/paycadoo`;
  const stop = async () => {
    if (child.exitCode === null) {
      child.kill();
      await new Promise((resolve) => child.once("close", resolve));
    }
    remove();
  };
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) break;
    if (await fetch(url).then(() => true, () => false)) return { url, project, stop };
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  await stop();
  throw new Error("the webhook example did not start");
};
