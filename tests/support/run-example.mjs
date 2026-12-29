import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { root } from "./openapi.mjs";

const DEFAULT_ENDPOINT = "https://api.paycadoo.com";

const LANGUAGES = {
  js: {
    file: "example.js",
    command: "node",
    variable: "PAYCADOO_JS_CLIENT",
    installed: "node_modules/@paycadoo/client",
    code: ["dist", "package.json"],
    target: "node_modules/@paycadoo/client",
  },
  php: {
    file: "example.php",
    command: "php",
    variable: "PAYCADOO_PHP_CLIENT",
    installed: "vendor/paycadoo/client",
    code: ["src", "composer.json"],
    target: "vendor/paycadoo/client",
  },
};

export const hasPhp = spawnSync("php", ["-v"]).status === 0;

/** Where the client package is, or `undefined` when nobody gave one. */
export const findClient = (lang) => {
  const { variable, installed } = LANGUAGES[lang];
  if (process.env[variable]) return resolve(process.env[variable]);
  const directory = join(root, installed);
  return existsSync(directory) ? directory : undefined;
};

/** Why an example cannot run here, or `false` when it can. */
export const skipReason = (lang) => {
  if (lang === "php" && !hasPhp) return "php is not installed";
  return findClient(lang) ? false : `no client package: set ${LANGUAGES[lang].variable} to its directory`;
};

/** Points the copied client at another address, so that the example stays as it is. */
const replaceEndpoint = (directory, apiUrl) => {
  let replaced = 0;
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(js|php)$/.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    const code = readFileSync(file, "utf8");
    if (!code.includes(DEFAULT_ENDPOINT)) continue;
    writeFileSync(file, code.replaceAll(DEFAULT_ENDPOINT, apiUrl));
    replaced += 1;
  }
  if (replaced === 0) throw new Error(`the client does not contain ${DEFAULT_ENDPOINT}`);
};

const writeAutoload = (project) => {
  const client = join(project, "vendor/paycadoo/client");
  const { autoload } = JSON.parse(readFileSync(join(client, "composer.json"), "utf8"));
  const [prefix, path] = Object.entries(autoload["psr-4"])[0];
  writeFileSync(
    join(project, "vendor/autoload.php"),
    `<?php
spl_autoload_register(function ($class) {
    $prefix = ${JSON.stringify(prefix)};
    if (strncmp($class, $prefix, strlen($prefix)) === 0) {
        $name = str_replace('\\\\', '/', substr($class, strlen($prefix)));
        require __DIR__ . '/paycadoo/client/${[path].flat()[0]}' . $name . '.php';
    }
});
`,
  );
};

/** A throw-away project: the untouched example next to an installed client. */
export const prepareExample = (id, lang, apiUrl) => {
  const { file, code, target } = LANGUAGES[lang];
  const project = mkdtempSync(join(tmpdir(), `paycadoo-${id}-`));
  const client = findClient(lang);

  cpSync(join(root, "examples", id, file), join(project, file));
  for (const name of code) cpSync(join(client, name), join(project, target, name), { recursive: true });
  replaceEndpoint(join(project, target), apiUrl);

  if (lang === "js") {
    writeFileSync(join(project, "package.json"), '{ "type": "module" }\n');
    const express = join(root, "node_modules/express");
    if (existsSync(express)) symlinkSync(express, join(project, "node_modules/express"));
  } else {
    mkdirSync(join(project, "vendor"), { recursive: true });
    writeAutoload(project);
  }

  return { project, file, remove: () => rmSync(project, { recursive: true, force: true }) };
};

/** Runs an example to its end. A key in the output is replaced before anybody sees it. */
export const runExample = async (id, lang, { apiUrl, args = [], env = {} }) => {
  const { project, file, remove } = prepareExample(id, lang, apiUrl);
  try {
    return await new Promise((done, reject) => {
      const childEnv = { ...process.env, ...env };
      const child = spawn(LANGUAGES[lang].command, [file, ...args], { cwd: project, env: childEnv });
      let output = "";
      child.stdout.on("data", (chunk) => (output += chunk));
      child.stderr.on("data", (chunk) => (output += chunk));
      child.on("error", reject);
      child.on("close", (code) => {
        const key = childEnv.PAYCADOO_API_KEY;
        done({ code, output: key ? output.replaceAll(key, "[api key]") : output });
      });
    });
  } finally {
    remove();
  }
};

/** `node tests/support/run-example.mjs <example> --api-url <address> [--lang js|php] [arguments…]` */
const main = async ([id, ...rest]) => {
  const take = (name) => {
    const at = rest.indexOf(name);
    return at === -1 ? undefined : rest.splice(at, 2)[1];
  };
  const apiUrl = take("--api-url");
  const lang = take("--lang");
  if (!id || !apiUrl || !process.env.PAYCADOO_API_KEY) {
    console.error(
      "Usage: PAYCADOO_API_KEY=… node tests/support/run-example.mjs <example> --api-url <address> [--lang js|php] [arguments…]",
    );
    return 2;
  }

  let failed = false;
  for (const name of lang ? [lang] : ["js", "php"]) {
    const reason = skipReason(name);
    if (reason) {
      console.error(`[${name}] not run: ${reason}`);
      failed = true;
      continue;
    }
    const { code, output } = await runExample(id, name, { apiUrl: apiUrl.replace(/\/$/, ""), args: rest });
    console.log(`[${name}] exit code ${code}\n${output.trimEnd()}`);
    failed ||= code !== 0;
  }
  return failed ? 1 : 0;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = await main(process.argv.slice(2));
}
