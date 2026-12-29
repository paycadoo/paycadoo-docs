import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { clientMethods, phpCall } from "../src/reference/client-methods.ts";
import { buildReference, inlineHtml, normalize, splitBlocks } from "../src/reference/model.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const source = read("openapi/paycadoo-v2.yaml");
const polish = JSON.parse(read("src/reference/translations.pl.json"));
const operationsOf = (reference) => reference.groups.flatMap((group) => group.operations);
const find = (id) => operationsOf(buildReference(source, null)).find((operation) => operation.id === id);

test("lists every operation of the specification once", () => {
  const expected = [...source.matchAll(/operationId: (\w+)/g)].map(([, id]) => id);
  const listed = operationsOf(buildReference(source, polish)).map((operation) => operation.id);
  assert.deepEqual(listed.sort(), expected.sort());
});

test("every text of the specification has a Polish translation", () => {
  const { missing } = buildReference(source, polish);
  assert.deepEqual(missing, [], `add to src/reference/translations.pl.json:\n${missing.join("\n")}`);
});

// The interactive reference shows the whole document, also the schemas of errors the list leaves out.
test("every text of the interactive reference has a Polish translation", () => {
  const missing = new Set();
  const check = (text) => polish[normalize(text)] ?? missing.add(normalize(text));
  const walk = (node) => {
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value !== "string") walk(value);
      else if (key === "summary") check(value);
      // Descriptions of responses are replaced by our own texts for each status.
      else if (key === "description" && !node.isResponse) splitBlocks(value).forEach(({ text }) => check(text));
    }
  };
  const spec = parse(source);
  const operations = Object.values(spec.paths).flatMap((item) => Object.values(item));
  for (const { responses } of [...operations, spec.components])
    for (const response of Object.values(responses ?? {})) response.isResponse = true;
  walk(spec);
  assert.deepEqual([...missing], [], "add to src/reference/translations.pl.json");
});

test("every operation has a client method", () => {
  const without = operationsOf(buildReference(source, null)).filter(({ id }) => !clientMethods[id]?.length);
  assert.deepEqual(without.map(({ id }) => id), [], "add to src/reference/client-methods.ts");
  assert.equal(phpCall("subscriptions.items.end"), "$paycadoo->subscriptions->items->end()");
});

test("a text without a translation stays English and is marked", () => {
  const spec = `
paths:
  /v2/coupons:
    get: { operationId: listCoupons, summary: Coupons, responses: { '200': { description: OK } } }`;
  const reference = buildReference(spec, {});
  assert.deepEqual(operationsOf(reference)[0].summary, { text: "Coupons", lang: "en" });
  assert.deepEqual(reference.missing, ["Coupons"]);
});

test("describes nested, nullable and mutually exclusive fields", () => {
  const { request } = find("createOrder");
  const field = (body, name) => body.fields.find((candidate) => candidate.name === name);
  assert.equal(field(request, "price").required, true);
  assert.equal(field(request, "items").type, "object[]");
  assert.deepEqual(field(request, "items").body.fields.map(({ name }) => name), ["name", "price", "qty"]);
  assert.deepEqual(request.choices, [{ kind: "oneOf", names: ["customer", "customerId"] }]);

  const [created] = find("getOrder").responses;
  assert.equal(field(created.body, "merchantId").type, "string | null");
  assert.ok(field(field(created.body, "payments").body, "refundedAmount"));
});

test("a schema that contains itself does not loop", () => {
  const spec = `
paths:
  /v2/trees:
    get:
      operationId: getTree
      responses: { '200': { content: { application/json: { schema: { $ref: '#/components/schemas/Tree' } } } } }
components: { schemas: { Tree: { type: object, properties: { children: { type: array, items: { $ref: '#/components/schemas/Tree' } } } } } }`;
  const [operation] = operationsOf(buildReference(spec, null));
  assert.deepEqual(operation.responses[0].body.fields.map(({ name }) => name), ["children"]);
});

test("reads error codes for each HTTP status", () => {
  const codes = (id, status) => find(id).responses.find((response) => response.status === status).codes;
  assert.deepEqual(codes("createOrder", "409"), ["ORDER_ALREADY_EXISTS"]);
  assert.deepEqual(codes("refundPayment", "409"), [
    "REFUND_AMOUNT_EXCEEDED",
    "REFUND_IN_PROGRESS",
    "PAYMENT_NOT_REFUNDABLE",
  ]);
  assert.deepEqual(codes("refundPayment", "502"), ["REFUND_PROVIDER_ERROR"]);
  assert.deepEqual(codes("listProducts", "422"), ["RESULT_TOO_LARGE"]);
  assert.deepEqual(codes("startPayment", "404"), ["ORDER_NOT_FOUND"]);
  assert.deepEqual(codes("startPayment", "502"), ["PAYMENT_PROVIDER_ERROR", "VOUCHER_PROVIDER_UNAVAILABLE"]);
  assert.ok(codes("startPayment", "400").includes("VOUCHER_EXPIRED"));
});

test("escapes HTML of the specification", () => {
  assert.equal(inlineHtml("`<id>` **now** & <b>"), '<code>&lt;id&gt;</code> <strong>now</strong> &amp; &lt;b&gt;');
});
