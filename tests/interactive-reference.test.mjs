/** The interactive reference only shows the API: the browser never sends a request. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { translateFixedText } from "../src/reference/scalar-texts.pl.ts";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("sending requests and the proxy of Scalar are off", () => {
  const page = read("src/components/ApiReference.astro");
  for (const setting of ["hideTestRequestButton: true", "hideClientButton: true", 'proxyUrl: ""', "telemetry: false", "agent: { disabled: true }"])
    assert.ok(page.includes(setting), `the page no longer sets ${setting}`);
});

test("the switch of languages is ours: the page chooses the client in Scalar", () => {
  const page = read("src/components/ApiReference.astro");
  for (const client of ["custom/javascript", "custom/php", "shell/curl"]) assert.ok(page.includes(client));
  assert.match(page, /defaultHttpClient: languages\.get\(language\)/);
});

// Without the base path the menu does not scroll to an operation on a page opened without an anchor.
test("Scalar uses the same start of addresses as the menu", () => {
  const page = read("src/components/ApiReference.astro");
  assert.ok(page.includes('pathRouting: { basePath: "#api" }'));
  // Links copied earlier, also those to a field: #tag/group-orders/createOrder.body.amount.
  assert.ok(page.includes('name.startsWith("tag/") ? `api/${name}`'));
  assert.match(page, /\[operation\.id, `api\/tag\//);
});

test("the old addresses of the reference redirect with and without the last slash", () => {
  const redirects = read("public/_redirects").trim().split("\n");
  for (const language of ["pl", "en"])
    for (const address of [`/${language}/api`, `/${language}/api/`])
      assert.ok(redirects.includes(`${address} /${language}/reference/ 301`), address);
});

test("the CSP lets the browser talk only to this site", () => {
  const csp = read("public/_headers").match(/Content-Security-Policy: (.+)/)[1];
  assert.match(csp, /default-src 'self'/);
  const connect = csp.match(/connect-src ([^;]+)/)?.[1] ?? "'self'";
  assert.equal(connect.trim(), "'self'");
});

test("labels written into the code of Scalar are in Polish", () => {
  assert.equal(translateFixedText("Copied to the clipboard"), "Skopiowano do schowka");
  assert.equal(translateFixedText(" No results found "), " Brak wyników ");
  assert.equal(translateFixedText("Code sample"), "Przykład kodu");
  assert.equal(translateFixedText("array of"), "tablica:");
  assert.equal(translateFixedText("Copy cURL code"), "Kopiuj kod (cURL)");
  assert.equal(translateFixedText("Notifications alt+T"), "Powiadomienia alt+T");
  assert.equal(translateFixedText("Copy of the order"), "Copy of the order");
});
