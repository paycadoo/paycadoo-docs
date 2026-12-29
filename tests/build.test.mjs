/** Runs the real `npm run build` on copies of the site, whole and broken on purpose. */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SLUGS = ["getting-started", "first-payment", "webhooks", "refunds", "subscriptions", "vouchers", "errors", "migration"];

const page = (title, body) => `---\ntitle: ${title}\n---\n\n${body}\n`;
const EXAMPLE = 'import Example from "~/components/Example.astro";\n\n<Example id="hello" />';

/** The site with one-line pages and one example, so the test does not depend on the content. */
function copySite(t) {
  // Inside the repository, so that packages resolve from its node_modules.
  mkdirSync(join(root, ".test-sites"), { recursive: true });
  const site = mkdtempSync(join(root, ".test-sites/site-"));
  t.after(() => rmSync(site, { recursive: true, force: true }));
  for (const name of ["src", "public", "openapi", "scripts", "astro.config.mjs", "package.json", "tsconfig.json"])
    cpSync(join(root, name), join(site, name), { recursive: true });

  for (const language of ["pl", "en"]) {
    const docs = join(site, "src/content/docs", language);
    const reference = readFileSync(join(docs, "reference.mdx"));
    rmSync(docs, { recursive: true });
    mkdirSync(docs);
    writeFileSync(join(docs, "reference.mdx"), reference);
    writeFileSync(join(docs, "index.mdx"), page("Start", EXAMPLE));
    for (const slug of SLUGS) writeFileSync(join(docs, `${slug}.mdx`), page(slug, "Text."));
  }
  mkdirSync(join(site, "examples/hello"), { recursive: true });
  writeFileSync(join(site, "examples/hello/example.js"), 'console.log("hello");\n');
  writeFileSync(join(site, "examples/hello/example.php"), '<?php\n\necho "hello";\n');
  return site;
}

function build(site) {
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" };
  return new Promise((resolve) => {
    execFile("npm", ["run", "build"], { cwd: site, env, maxBuffer: 2 ** 26 }, (error, stdout, stderr) =>
      resolve({ failed: error !== null, output: stdout + stderr }),
    );
  });
}

function edit(file, from, to) {
  const before = readFileSync(file, "utf8");
  assert.ok(before.includes(from), `${file} no longer contains ${from}`);
  writeFileSync(file, before.replace(from, to));
}

test("building the site", { concurrency: 2, timeout: 300_000 }, async (t) => {
  await Promise.all([
    t.test("passes, and a new operation needs only a new specification", async (t) => {
      const site = copySite(t);
      edit(
        join(site, "openapi/paycadoo-v2.yaml"),
        "\npaths:\n",
        "\npaths:\n  /v2/coupons:\n    get: { operationId: listCoupons, summary: Coupons, responses: { '200': { description: OK } } }\n",
      );
      const { failed, output } = await build(site);
      assert.equal(failed, false, output);
      const html = readFileSync(join(site, "dist/pl/reference/index.html"), "utf8");
      assert.match(html, /data-operation="listCoupons"/);
      assert.match(html, /<h3 id="listCoupons" lang="en"/);
    }),

    t.test("fails when an operation disappears from the list", async (t) => {
      const site = copySite(t);
      edit(
        join(site, "src/components/Operations.astro"),
        "{group.operations.map((operation) => {",
        '{group.operations.filter(({ id }) => id !== "createVoucher").map((operation) => {',
      );
      const { failed, output } = await build(site);
      assert.equal(failed, true);
      assert.match(output, /pl\/reference\/index\.html: operation createVoucher \(POST \/v2\/vouchers\) is listed 0 times/);
      assert.match(output, /en\/reference\/index\.html: operation createVoucher/);
    }),

    t.test("fails when an example has no PHP version", async (t) => {
      const site = copySite(t);
      rmSync(join(site, "examples/hello/example.php"));
      const { failed, output } = await build(site);
      assert.equal(failed, true);
      assert.match(output, /Missing or empty examples\/hello\/example\.php/);
    }),

    t.test("fails on a page without a pair, a dead link and a dead anchor", async (t) => {
      const site = copySite(t);
      writeFileSync(
        join(site, "src/content/docs/pl/extra.mdx"),
        page("Extra", "[a](/pl/nowhere/) [b](/pl/reference/#nothing) [c](/pl/reference/#createOrder)"),
      );
      const { failed, output } = await build(site);
      assert.equal(failed, true);
      assert.match(output, /pl\/extra\/index\.html has no pair en\/extra\/index\.html/);
      assert.match(output, /\/pl\/nowhere\/ leads nowhere/);
      assert.match(output, /\/pl\/reference\/#nothing has no such anchor/);
      assert.doesNotMatch(output, /#createOrder/);
    }),
  ]);
});
