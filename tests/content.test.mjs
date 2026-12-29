import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { listOperations, loadSpec, root } from "./support/openapi.mjs";
import { METHODS } from "./support/methods.mjs";

const LANGUAGES = ["pl", "en"];
const SLUGS = [
  "index",
  "getting-started",
  "first-payment",
  "webhooks",
  "refunds",
  "subscriptions",
  "vouchers",
  "errors",
  "migration",
];

/** Keys and addresses that must not appear on a public page. */
const PRIVATE = [
  /localhost|\bstaging\b|\.dev\.|\.internal\b/i,
  /\b(?:API-S[A-Z]?|IPN-S)[-\w]*/,
];

const fileOf = (language, slug) => join(root, "src/content/docs", language, `${slug}.mdx`);

/** Frontmatter, body, and the body without code, where prose and links are. */
const read = (language, slug) => {
  const source = readFileSync(fileOf(language, slug), "utf8");
  const [, frontmatter, body] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  assert.ok(frontmatter, "the page has no frontmatter");
  const prose = body.replace(/^```[\s\S]*?^```$/gm, "").replace(/`[^`\n]*`/g, "``");
  return { source, meta: parse(frontmatter), body, prose };
};

const examplesOf = ({ body }) => [...body.matchAll(/<Example id="([^"]+)" \/>/g)].map(([, id]) => id);
const linksOf = ({ prose }) => [...prose.matchAll(/\]\(([^)\s]+)\)/g)].map(([, href]) => href);

/** What has to be the same in both languages: headings, tables, code blocks, examples and links. */
const shapeOf = (page) => ({
  headings: page.prose.match(/^#+ /gm) ?? [],
  rows: (page.prose.match(/^\|/gm) ?? []).length,
  items: (page.prose.match(/^(?:-|\d+\.) /gm) ?? []).length,
  blocks: page.body.match(/^```\w+$/gm) ?? [],
  examples: examplesOf(page),
  links: linksOf(page).map((href) => href.replace(/^\/(?:pl|en)\//, "/").replace(/#[^/]*$/, "")),
});

for (const slug of SLUGS) {
  test(`${slug}: exists in both languages and says the same in the same order`, () => {
    for (const language of LANGUAGES) assert.ok(existsSync(fileOf(language, slug)), `${language}/${slug}.mdx is missing`);
    assert.deepEqual(shapeOf(read("en", slug)), shapeOf(read("pl", slug)));
  });
}

test("both languages have the same pages", () => {
  const [pl, en] = LANGUAGES.map((language) => readdirSync(join(root, "src/content/docs", language)).sort());
  assert.deepEqual(en, pl);
});

for (const language of LANGUAGES) {
  for (const slug of SLUGS.filter((name) => existsSync(fileOf(language, name)))) {
    const page = read(language, slug);

    test(`${language}/${slug}: title, description and no second title`, () => {
      assert.ok(page.meta.title && page.meta.description);
      assert.doesNotMatch(page.prose, /^# /m);
    });

    test(`${language}/${slug}: code samples come from examples/`, () => {
      assert.doesNotMatch(page.body, /^\s*```(?:js|jsx|ts|tsx|javascript|typescript|php)\b/m);
      for (const id of examplesOf(page)) {
        assert.ok(existsSync(join(root, "examples", id)), `there is no examples/${id}`);
      }
      assert.equal(page.body.includes("<Example "), page.body.includes('import Example from "~/components/Example.astro"'));
    });

    test(`${language}/${slug}: internal links stay in the language and lead somewhere`, () => {
      const operations = new Set(listOperations(loadSpec()).map(({ id }) => id));
      for (const href of linksOf(page).filter((link) => !link.startsWith("https://"))) {
        const [, target, anchor] = href.match(new RegExp(`^(?:/${language}/((?:[a-z-]+/)?))?(?:#([\\w\\p{L}-]+))?$`, "u")) ?? [];
        assert.ok(target !== undefined || anchor, `${href} is not a link of this language with a slash at the end`);
        const name = target === "" ? "index" : target?.slice(0, -1);
        if (name) assert.ok([...SLUGS, "reference"].includes(name), `${href}: no such page`);
        if (name === "reference" && anchor) assert.ok(operations.has(anchor), `${href}: no such operation`);
        if (name !== "reference" && anchor) {
          assert.ok(anchorsOf(name ? read(language, name) : page).includes(anchor), `${href}: no such heading`);
        }
      }
    });

    test(`${language}/${slug}: nothing private and no long dashes`, () => {
      for (const word of PRIVATE) assert.doesNotMatch(page.source, word);
      assert.doesNotMatch(page.source, /—/);
    });

    test(`${language}/${slug}: names only methods both clients have`, () => {
      const named = [...page.body.matchAll(/`((?:orders|payments|products|subscriptions|vouchers|refunds|paywall|exchange)\.[\w.]+)(?:\(\))?`/g)]
        .map(([, method]) => method);
      assert.deepEqual(named.filter((method) => !METHODS.has(method)), []);
    });
  }

  test(`${language}: every example is shown`, () => {
    const shown = new Set(SLUGS.flatMap((slug) => examplesOf(read(language, slug))));
    // The samples of the API reference are next to their operations.
    const ids = readdirSync(join(root, "examples")).filter((id) => !id.startsWith("api-"));
    assert.deepEqual(ids.filter((id) => !shown.has(id)), []);
  });
}

/** Anchors of the headings, made the way the site makes them. */
const anchorsOf = ({ body }) =>
  [...body.matchAll(/^#{2,} (.+)$/gm)].map(([, heading]) =>
    heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-"),
  );
