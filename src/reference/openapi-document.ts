import { parse } from "yaml";
import source from "../../openapi/paycadoo-v2.yaml?raw";
import { clientMethods, jsCall, phpCall } from "./client-methods";
import type { Locale } from "./index";
import { normalize, splitBlocks, titleOf } from "./model";
import polish from "./translations.pl.json";
import { ui } from "./ui";

type Json = Record<string, any>;

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"];

/**
 * The specification as the interactive reference shows it: texts in the language of the page,
 * operations grouped by the first part of the path, client methods under the description.
 */
export function openApiDocument(locale: Locale): Json {
  const translations: Record<string, string> = locale === "pl" ? polish : {};
  const line = (english: string) => translations[normalize(english)] ?? normalize(english);
  const markdown = (english: string) =>
    splitBlocks(english)
      .map(({ kind, text }) => (kind === "item" ? `- ${line(text)}` : line(text)))
      .join("\n\n");

  /** Translates every `summary` and `description` that is a text, not a field of that name. */
  const translate = (node: any): any => {
    if (Array.isArray(node)) return node.map(translate);
    if (node === null || typeof node !== "object") return node;
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => {
        if (typeof value !== "string") return [key, translate(value)];
        if (key === "description") return [key, markdown(value)];
        return [key, key === "summary" ? line(value) : value];
      }),
    );
  };

  const spec: Json = translate(parse(source));
  const tags = new Set<string>();
  for (const [path, item] of Object.entries<Json>(spec.paths)) {
    const tag = line(titleOf(path.split("/")[2] ?? "other"));
    tags.add(tag);
    for (const operation of HTTP_METHODS.flatMap((method) => item[method] ?? [])) {
      operation.tags = [tag];
      // The specification says only "Error" or "Created" here.
      for (const [status, response] of Object.entries<Json>(operation.responses))
        operation.responses[status] = {
          ...(response.$ref ? spec.components.responses[response.$ref.split("/").pop()!] : response),
          description: ui[locale].statuses[status] ?? response.description,
        };
      const methods = clientMethods[operation.operationId] ?? [];
      const calls = methods.flatMap((method) => [
        `- JavaScript: \`${jsCall(method)}\``,
        `- PHP: \`${phpCall(method)}\``,
      ]);
      if (calls.length > 0)
        operation.description = [operation.description, `${ui[locale].client}:`, calls.join("\n")]
          .filter(Boolean)
          .join("\n\n");
    }
  }
  return { ...spec, servers: [{ url: "https://api.paycadoo.com" }], tags: [...tags].map((name) => ({ name })) };
}
