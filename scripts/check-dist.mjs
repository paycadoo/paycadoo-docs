/**
 * Checks the built site: node scripts/check-dist.mjs [dist] [specification]
 *
 * - the operation list of each language holds exactly the operations of the specification,
 * - so does the document of the interactive reference, and its texts are translated,
 * - every page has a pair in the other language,
 * - internal links, files and anchors exist,
 * - every code example has a JavaScript and a PHP version.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { parse as parseHtml } from "node-html-parser";
import { parse as parseYaml } from "yaml";

const SITE = "https://docs.paycadoo.com";
const LANGUAGES = ["pl", "en"];
const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "options", "trace"];

const [dist = "dist", specification = "openapi/paycadoo-v2.yaml"] = process.argv.slice(2);
const errors = [];

const pages = new Map(
  readdirSync(dist, { recursive: true })
    .filter((file) => file.endsWith(".html"))
    .map((file) => {
      const root = parseHtml(readFileSync(join(dist, file), "utf8"), { blockTextElements: { script: true, style: true } });
      const ids = new Set(root.querySelectorAll("[id]").map((element) => element.id));
      return [file.split(sep).join("/"), { root, ids }];
    }),
);

checkOperations();
checkTranslations();
checkPairs();
checkLinks();
checkExamples();

if (errors.length > 0) {
  console.error(`The built site has ${errors.length} problem(s):\n${errors.map((error) => `- ${error}`).join("\n")}`);
  process.exit(1);
}
console.log(`Checked ${pages.size} pages.`);

function checkOperations() {
  const spec = parseYaml(readFileSync(specification, "utf8"));
  const expected = Object.entries(spec.paths ?? {}).flatMap(([path, item]) =>
    HTTP_METHODS.filter((method) => item[method]).map((method) => ({
      id: item[method].operationId,
      name: `${item[method].operationId} (${method.toUpperCase()} ${path})`,
    })),
  );
  if (expected.length === 0) errors.push(`${specification} has no operations`);

  for (const language of LANGUAGES) {
    const file = `${language}/reference/index.html`;
    const page = pages.get(file);
    if (!page) {
      errors.push(`${file} is missing`);
      continue;
    }
    const listed = page.root
      .querySelectorAll("[data-operation]")
      .map((element) => `${element.getAttribute("data-operation")} (${element.getAttribute("data-endpoint")})`);
    for (const { id, name } of expected) {
      const count = listed.filter((other) => other === name).length;
      if (count !== 1) errors.push(`${file}: operation ${name} is listed ${count} times`);
      if (!page.ids.has(id)) errors.push(`${file}: no anchor #${id}`);
    }
    for (const name of listed)
      if (!expected.some((operation) => operation.name === name))
        errors.push(`${file}: operation ${name} is not in the specification`);

    const documentFile = `${language}/openapi.json`;
    const document = JSON.parse(readFileSync(join(dist, documentFile), "utf8"));
    for (const { id, name } of expected)
      if (!Object.values(document.paths).some((item) => HTTP_METHODS.some((method) => item[method]?.operationId === id)))
        errors.push(`${documentFile}: no operation ${name}`);
  }
}

function checkTranslations() {
  const [polish, english] = LANGUAGES.map((language) =>
    JSON.parse(readFileSync(join(dist, language, "openapi.json"), "utf8")),
  );
  const compare = (node, other, path) => {
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value !== "string") compare(value, other[key], `${path}/${key}`);
      else if (["summary", "description"].includes(key) && value === other[key])
        errors.push(`pl/openapi.json: ${path}/${key} is in English, add to translations.pl.json: ${value}`);
    }
  };
  compare(polish, english, "");
}

function checkPairs() {
  for (const file of pages.keys()) {
    const [language, ...rest] = file.split("/");
    if (!LANGUAGES.includes(language)) continue;
    for (const other of LANGUAGES) {
      const pair = [other, ...rest].join("/");
      if (!pages.has(pair)) errors.push(`${file} has no pair ${pair}`);
    }
  }
}

function checkLinks() {
  for (const [file, { root }] of pages) {
    const base = `${SITE}/${file.replace(/index\.html$/, "")}`;
    for (const element of root.querySelectorAll("[href], [src]")) {
      const link = element.getAttribute("href") ?? element.getAttribute("src");
      const url = new URL(link, base);
      if (url.origin !== SITE) continue;
      const target = findFile(decodeURIComponent(url.pathname).slice(1));
      const anchor = decodeURIComponent(url.hash.slice(1));
      if (!target) errors.push(`${file}: ${link} leads nowhere`);
      else if (anchor && pages.has(target) && !pages.get(target).ids.has(anchor))
        errors.push(`${file}: ${link} has no such anchor`);
    }
  }
}

function findFile(path) {
  const candidates = path === "" || path.endsWith("/") ? [`${path}index.html`] : [path, `${path}.html`];
  return candidates.find((candidate) => pages.has(candidate) || existsSync(join(dist, candidate)));
}

function checkExamples() {
  for (const [file, { root }] of pages) {
    for (const example of root.querySelectorAll("[data-example]")) {
      for (const language of ["js", "php"]) {
        const code = example.querySelector(`pre[data-language="${language}"]`);
        if (!code?.textContent.trim())
          errors.push(`${file}: example ${example.getAttribute("data-example")} has no ${language} version`);
      }
    }
    for (const code of root.querySelectorAll("pre[data-language]")) {
      const language = code.getAttribute("data-language");
      if (["js", "ts", "jsx", "tsx", "php"].includes(language) && !code.closest("[data-example]"))
        errors.push(`${file}: a ${language} code block outside <Example>`);
    }
  }
}
