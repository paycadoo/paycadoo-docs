/** The interactive reference only shows the API: the browser never sends a request. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("sending requests and the proxy of Scalar are off", () => {
  const page = read("src/pages/[locale]/api.astro");
  for (const setting of ["hideTestRequestButton: true", "hideClientButton: true", 'proxyUrl: ""', "telemetry: false", "agent: { disabled: true }"])
    assert.ok(page.includes(setting), `the page no longer sets ${setting}`);
});

test("the CSP lets the browser talk only to this site", () => {
  const csp = read("public/_headers").match(/Content-Security-Policy: (.+)/)[1];
  assert.match(csp, /default-src 'self'/);
  const connect = csp.match(/connect-src ([^;]+)/)?.[1] ?? "'self'";
  assert.equal(connect.trim(), "'self'");
});
