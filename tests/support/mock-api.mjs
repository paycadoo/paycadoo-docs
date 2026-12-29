import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createValidator, listOperations, loadSpec, sample } from "./openapi.mjs";

export const API_KEY = "example-api-key";

const readBody = async (request) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
};

const failure = (status, code, extra = {}) => ({ status, body: { code, message: code, ...extra } });

/** One query or header value read the way its schema says, or a problem. */
const coerce = (schema, values, name, problems) => {
  if (schema.type === "array") return values;
  if (values.length > 1) problems.push(`${name} is repeated`);
  if (schema.type === "boolean" && ["true", "false"].includes(values[0])) {
    return values[0] === "true";
  }
  return values[0];
};

/**
 * A stand-in for the API. It checks every request against the OpenAPI document: path, parameters,
 * key, body, and refuses unknown fields. Its own answers are checked too.
 *
 * `answers` replaces the answer of an operation: `{ createOrder: (request, usual) => … }`.
 * `usual()` does what the stand-in does by default; `null` drops the connection. A third argument
 * has `failure`, which makes an error answer, and `orders`, the stored orders. `request.attempt`
 * counts the requests of that operation from 1.
 */
export const startMockApi = async ({ answers = {} } = {}) => {
  const spec = loadSpec();
  const operations = listOperations(spec);
  const validate = createValidator(spec);
  const schemaOf = (name) => ({ $ref: `#/components/schemas/${name}` });

  const requests = [];
  const problems = [];
  const orders = new Map();
  const payments = new Map();

  const addPayment = (order, fields) => {
    const payment = {
      ...sample(spec, schemaOf("Payment")),
      id: randomUUID(),
      orderId: order.id,
      status: "PENDING",
      amount: order.price,
      currency: order.currency,
      orderCurrencyAmount: order.price,
      refundedAmount: 0,
      ...fields,
    };
    order.payments.push(payment);
    payments.set(payment.id, payment);
    return payment;
  };

  const addOrder = (fields = {}) => {
    const { payments: paid = [], ...rest } = fields;
    const price = rest.price ?? 12_900;
    const order = {
      ...sample(spec, schemaOf("Order")),
      id: randomUUID(),
      status: "CREATED",
      price,
      currentPrice: price,
      paidAmount: 0,
      refundedAmount: 0,
      remainingAmount: price,
      items: [],
      ...rest,
      payments: [],
    };
    orders.set(order.id, order);
    paid.forEach((payment) => addPayment(order, payment));
    return order;
  };

  const usual = {
    createOrder: ({ body }) => {
      const taken = [...orders.values()].some(
        ({ id, merchantId }) =>
          id === body.id || (body.merchantId !== undefined && merchantId === body.merchantId),
      );
      if (taken) return failure(409, "ORDER_ALREADY_EXISTS");
      const { id = randomUUID(), merchantId = null, title, price, currency } = body;
      const order = addOrder({ id, merchantId, title, price, currency });
      return {
        status: 201,
        body: { orderId: order.id, paywallUrl: `https://paywall.example/${order.id}` },
      };
    },
    listInvoiceOrders: ({ query }) => ({
      status: 200,
      body: {
        data: [...orders.values()].filter(
          ({ id, merchantId }) =>
            id === query.invoiceId ||
            merchantId === query.invoiceId ||
            merchantId?.startsWith(`${query.invoiceId}/`),
        ),
      },
    }),
    getOrder: ({ params }) =>
      orders.has(params.id)
        ? { status: 200, body: orders.get(params.id) }
        : failure(404, "ORDER_NOT_FOUND"),
    getPaywallUrl: ({ params }) => {
      const order = orders.get(params.id);
      if (!order) return failure(404, "ORDER_NOT_FOUND");
      if (!["CREATED", "PENDING"].includes(order.status)) return failure(409, "ORDER_INVALID_STATUS");
      return { status: 200, body: { url: `https://paywall.example/${params.id}` } };
    },
    startPayment: ({ params, body }) => {
      const order = orders.get(params.id);
      if (!order) return failure(404, "ORDER_NOT_FOUND");
      return {
        status: 201,
        body: {
          ...addPayment(order, { paymentMethodId: body.paymentMethodId }),
          redirectUrl: "https://bank.example/pay",
          redirectIframeAllowed: false,
          rejectReason: null,
        },
      };
    },
    getPayment: ({ params }) =>
      payments.has(params.id)
        ? { status: 200, body: payments.get(params.id) }
        : failure(404, "PAYMENT_NOT_FOUND"),
  };

  /** An operation without its own rule answers with the smallest body its schema allows. */
  const bySchema = (operation) => {
    const [status, response] = Object.entries(operation.responses).find(([code]) => code < "300");
    return {
      status: Number(status),
      body: sample(spec, response.content["application/json"].schema),
    };
  };

  const checkRequest = (operation, request, url, text) => {
    const found = [];
    const params = operation.pattern.exec(url.pathname).groups ?? {};
    const query = {};
    const known = operation.parameters.filter(({ in: place }) => place === "query");

    for (const name of new Set(url.searchParams.keys())) {
      const parameter = known.find((candidate) => candidate.name === name);
      if (!parameter) found.push(`unknown query parameter ${name}`);
      else query[name] = coerce(parameter.schema, url.searchParams.getAll(name), name, found);
    }

    for (const { name, in: place, required, schema } of operation.parameters) {
      const value =
        place === "path"
          ? decodeURIComponent(params[name])
          : place === "header"
            ? request.headers[name.toLowerCase()]
            : query[name];
      if (value === undefined) {
        if (required) found.push(`missing ${place} parameter ${name}`);
      } else {
        found.push(...validate(schema, value).map((problem) => `${name}: ${problem}`));
      }
    }

    let body;
    if (operation.body) {
      if (request.headers["content-type"]?.split(";")[0] !== "application/json") {
        found.push("content-type is not application/json");
      }
      try {
        body = JSON.parse(text);
        found.push(...validate(operation.body, body).map((problem) => `body: ${problem}`));
      } catch {
        found.push("body is not JSON");
      }
    } else if (text) {
      found.push("unexpected body");
    }

    return { found, params, query, body };
  };

  const answer = async (request, url) => {
    const text = await readBody(request);
    const operation = operations.find(
      ({ method, pattern }) => method === request.method && pattern.test(url.pathname),
    );
    if (!operation) {
      problems.push(`${request.method} ${url.pathname}: no such operation`);
      return failure(404, "NOT_FOUND");
    }
    if (request.headers["x-api-key"] !== API_KEY) {
      problems.push(`${operation.id}: wrong x-api-key`);
      return failure(401, "INVALID_API_KEY");
    }

    const { found, ...input } = checkRequest(operation, request, url, text);
    const attempt = 1 + requests.filter((earlier) => earlier.operation === operation.id).length;
    const seen = { operation: operation.id, attempt, headers: request.headers, ...input };
    requests.push(seen);
    if (found.length > 0) {
      problems.push(...found.map((problem) => `${operation.id}: ${problem}`));
      return failure(400, "VALIDATION_ERROR", { errors: found.map((message) => ({ message })) });
    }

    const byDefault = () => usual[operation.id]?.(seen) ?? bySchema(operation);
    const result = answers[operation.id]
      ? answers[operation.id](seen, byDefault, { failure, orders })
      : byDefault();
    if (result) {
      const declared = operation.responses[result.status];
      if (declared) {
        const schema = declared.$ref
          ? spec.components.responses[declared.$ref.split("/").at(-1)].content["application/json"].schema
          : declared.content["application/json"].schema;
        problems.push(
          ...validate(schema, result.body).map(
            (problem) => `${operation.id}: the stand-in answered against the schema: ${problem}`,
          ),
        );
      } else {
        problems.push(`${operation.id}: ${result.status} is not in the document`);
      }
    }
    return result;
  };

  const server = createServer(async (request, response) => {
    const result = await answer(request, new URL(request.url, "http://localhost"));
    if (!result) {
      request.socket.destroy();
      return;
    }
    response.writeHead(result.status, {
      "content-type": "application/json",
      "x-request-id": request.headers["x-request-id"] ?? randomUUID(),
    });
    response.end(JSON.stringify(result.body));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    requests,
    problems,
    addOrder,
    close: () =>
      new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
  };
};
