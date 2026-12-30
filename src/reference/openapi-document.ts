import { parse } from "yaml";
import source from "../../openapi/paycadoo-v2.yaml?raw";
import type { Locale } from "./index";
import { normalize, splitBlocks, titleOf } from "./model";
import polish from "./translations.pl.json";
import { ui } from "./ui";

type Json = Record<string, any>;

/** The guide that shows an operation at work. */
const guides: Record<string, { slug: string; en: string; pl: string }> = {
  createOrder: { slug: "first-payment", en: "First payment", pl: "Pierwsza płatność" },
  startPayment: { slug: "first-payment", en: "First payment", pl: "Pierwsza płatność" },
  refundPayment: { slug: "refunds", en: "Refunds", pl: "Zwroty" },
  createSubscription: { slug: "subscriptions", en: "Subscriptions", pl: "Subskrypcje" },
  createSubscriptionItem: { slug: "subscriptions", en: "Subscriptions", pl: "Subskrypcje" },
  createVoucher: { slug: "vouchers", en: "Vouchers", pl: "Bony" },
};

const examples = import.meta.glob<string>("../../examples/api-*/example.{js,php}", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** The operation in both clients, from examples/api-<operation>/. Tests require both; without them only cURL stays. */
const codeSamples = (operationId: string) =>
  [
    { lang: "javascript", label: "JavaScript", file: "example.js" },
    { lang: "php", label: "PHP", file: "example.php" },
  ].flatMap(({ lang, label, file }) => {
    const code = examples[`../../examples/api-${operationId}/${file}`]?.trim();
    return code ? { lang, label, source: code } : [];
  });

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"];

/**
 * The specification as the interactive reference shows it: texts in the language of the page,
 * operations grouped by the first part of the path, the code of both clients next to each.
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
      operation["x-codeSamples"] = codeSamples(operation.operationId);
      const guide = guides[operation.operationId];
      if (guide)
        operation.description = `${operation.description ?? ""}\n\n${{ en: "Guide", pl: "Poradnik" }[locale]}: [${guide[locale]}](/${locale}/${guide.slug}/)`;
    }
  }
  return { ...spec, servers: [{ url: "https://api.paycadoo.com" }], tags: [...tags].map((name) => ({ name })) };
}
