import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assertSpecification } from "../scripts/fetch-openapi.mjs";

test("accepts the current specification", () => {
  assertSpecification(readFileSync(new URL("../openapi/paycadoo-v2.yaml", import.meta.url), "utf8"));
});

test("refuses anything else, so the file is not overwritten", () => {
  assert.throws(() => assertSpecification("<html><body>Not found</body></html>"), /OpenAPI 3\.1/);
  assert.throws(() => assertSpecification("openapi: 3.0.3\npaths: { /v2/orders: {} }"), /OpenAPI 3\.1/);
  assert.throws(() => assertSpecification("openapi: 3.1.0\npaths: { /v1/orders: {} }"), /under \/v2\//);
  assert.throws(() => assertSpecification("openapi: 3.1.0\npaths: {}"), /under \/v2\//);
});
