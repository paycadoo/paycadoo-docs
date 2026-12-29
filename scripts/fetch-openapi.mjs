/** Replaces openapi/paycadoo-v2.yaml with the specification the API serves. */
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

const SOURCE = "https://api.paycadoo.com/v2/openapi";
const TARGET = new URL("../openapi/paycadoo-v2.yaml", import.meta.url);

/** Throws unless the text is an OpenAPI 3.1 document of the API v2. */
export function assertSpecification(text) {
  const spec = parse(text);
  if (!/^3\.1\./.test(spec?.openapi)) throw new Error("not an OpenAPI 3.1 document");
  const paths = Object.keys(spec.paths ?? {});
  if (paths.length === 0 || !paths.every((path) => path.startsWith("/v2/")))
    throw new Error("expected only paths under /v2/");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);
  const text = await response.text();
  assertSpecification(text);
  writeFileSync(TARGET, text);
  console.log("openapi/paycadoo-v2.yaml updated");
}
