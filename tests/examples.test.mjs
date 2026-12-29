import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { METHODS } from "./support/methods.mjs";
import { root } from "./support/openapi.mjs";
import { newerThanPhp74 } from "./support/php74.mjs";
import { hasPhp } from "./support/run-example.mjs";

const REQUIRED = [
  "client",
  "first-payment",
  "check-order",
  "direct-payment",
  "payment-errors",
  "webhook",
  "refund",
  "manual-payment",
  "subscription",
  "subscription-price",
  "subscription-end",
  "voucher",
  "errors",
  "safe-create",
];

const directory = join(root, "examples");
const ids = readdirSync(directory);
const read = (id, file) => readFileSync(join(directory, id, file), "utf8");
const callsIn = (code, pattern, separator) =>
  [...code.matchAll(pattern)].map(([, path]) => path.split(separator).join("."));

test("every planned example exists", () => {
  assert.deepEqual(REQUIRED.filter((id) => !ids.includes(id)), []);
});

for (const id of ids) {
  test(`${id}: has a JavaScript and a PHP version`, () => {
    for (const file of ["example.js", "example.php"]) {
      assert.ok(existsSync(join(directory, id, file)), `examples/${id}/${file} is missing`);
    }
  });

  test(`${id}: JavaScript parses`, () => {
    const temporary = mkdtempSync(join(tmpdir(), "paycadoo-syntax-"));
    try {
      const file = join(temporary, "example.mjs");
      copyFileSync(join(directory, id, "example.js"), file);
      const { status, stderr } = spawnSync("node", ["--check", file], { encoding: "utf8" });
      assert.equal(status, 0, stderr);
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  });

  test(`${id}: PHP parses`, { skip: hasPhp ? false : "php is not installed" }, () => {
    const { status, stdout } = spawnSync("php", ["-l", join(directory, id, "example.php")], {
      encoding: "utf8",
    });
    assert.equal(status, 0, stdout);
  });

  test(`${id}: PHP works on 7.4`, () => {
    assert.deepEqual(newerThanPhp74(read(id, "example.php")), []);
  });

  test(`${id}: both versions call the same methods, all of them known`, () => {
    const js = callsIn(read(id, "example.js"), /paycadoo\.((?:\w+\.)+\w+)\(/g, ".");
    const php = callsIn(read(id, "example.php"), /\$paycadoo->((?:\w+->)+\w+)\(/g, "->");
    assert.deepEqual(php, js);
    assert.ok(js.length > 0);
    assert.deepEqual(js.filter((method) => !METHODS.has(method)), []);
  });

  test(`${id}: keys come from the environment and the address stays the default one`, () => {
    for (const file of ["example.js", "example.php"]) {
      const code = read(id, file);
      assert.match(code, /PAYCADOO_API_KEY/);
      assert.doesNotMatch(code, /endpoint|api\.paycadoo\.com/);
    }
  });
}

test("the PHP 7.4 check sees newer syntax", () => {
  const newer = {
    "named argument": "f(limit: 1);",
    enum: "enum Status { }",
    readonly: "class A { public readonly int $a; }",
    match: "$a = match ($b) { 1 => 2 };",
    "nullsafe operator": "$a?->b();",
    "union type": "function f(int|string $a) {}",
    attribute: "#[Pure]\nfunction f() {}",
    "promoted constructor property": "function __construct(private $a) {}",
    "catch without a variable": "try {} catch (A | B) {}",
    "function added in 8.0 or later": "str_contains($a, $b);",
    "first-class callable": "$f = strlen(...);",
  };
  for (const [name, code] of Object.entries(newer)) assert.deepEqual(newerThanPhp74(code), [name]);

  const allowed =
    "try { $a = $b ? c($d) : 'x: y'; A::b(1, C::D); } catch (A | B $e) {} // f(limit: 1)\nfunction f(?int $a): string {}";
  assert.deepEqual(newerThanPhp74(allowed), []);
});
