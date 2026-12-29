import { parse } from "yaml";

/** A text of the specification, translated when the translations have it. */
export type Text = { text: string; lang?: "en" };
export type Block = Text & { kind: "paragraph" | "item" };

export type Constraint = {
  kind: "format" | "enum" | "pattern" | "default" | "example" | "min" | "max" | "minItems" | "maxItems" | "minLength" | "maxLength";
  values: string[];
};

export type Field = {
  name: string;
  type: string;
  required: boolean;
  constraints: Constraint[];
  description: Block[];
  body: Body;
};

/** `choices`: groups of fields of which exactly one, or at least one, is required. */
export type Body = {
  description: Block[];
  fields: Field[];
  choices: { kind: "oneOf" | "anyOf"; names: string[] }[];
};

export type Response = { status: string; codes: string[]; body: Body };

export type Operation = {
  id: string;
  method: string;
  path: string;
  summary: Text;
  description: Block[];
  parameters: (Field & { in: string })[];
  request: Body | null;
  responses: Response[];
};

export type Reference = {
  intro: Block[];
  groups: { id: string; title: Text; operations: Operation[] }[];
  /** English texts without a translation. */
  missing: string[];
};

type Json = Record<string, any>;

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"];
const INT32_MAX = 2147483647;

/** Builds everything the operation list shows. `translations: null` keeps the original English. */
export function buildReference(source: string, translations: Record<string, string> | null): Reference {
  const spec: Json = parse(source);
  const missing = new Set<string>();

  const translate = (english: string): Text => {
    if (!translations) return { text: english };
    const text = translations[english];
    if (text) return { text };
    missing.add(english);
    return { text: english, lang: "en" };
  };
  const toBlocks = (markdown?: string): Block[] =>
    splitBlocks(markdown).map(({ kind, text }) => ({ kind, ...translate(text) }));

  const deref = (node: Json | undefined): Json => {
    if (!node?.$ref) return node ?? {};
    const target = node.$ref
      .replace(/^#\//, "")
      .split("/")
      .reduce((at: Json | undefined, key: string) => at?.[key], spec);
    if (!target) throw new Error(`Unknown reference ${node.$ref} in the specification`);
    const { $ref: _, ...siblings } = node;
    return { ...deref(target), ...siblings };
  };

  /** Resolves references and folds `allOf` and "this or null" into one schema. */
  const resolve = (node: Json | undefined): Json => {
    const { allOf, ...schema } = deref(node);
    const merged = (allOf ?? []).map(resolve).reduce(
      (all: Json, part: Json) => ({
        ...all,
        ...part,
        properties: { ...all.properties, ...part.properties },
        required: [...(all.required ?? []), ...(part.required ?? [])],
      }),
      schema,
    );
    const variants: Json[] = merged.oneOf ?? merged.anyOf ?? [];
    const concrete = variants.filter((variant) => variant.type !== "null");
    if (concrete.length === 1 && variants.length === 2) {
      const { oneOf: _o, anyOf: _a, ...rest } = merged;
      const inner = resolve(concrete[0]);
      return { ...inner, ...rest, type: [inner.type, "null"].flat() };
    }
    return merged;
  };

  const typeOf = (schema: Json): string => {
    const types = [schema.type ?? []].flat();
    if (types.length === 0) {
      const variants: Json[] = (schema.oneOf ?? schema.anyOf ?? []).map(resolve);
      return [...new Set(variants.map(typeOf))].join(" | ") || "any";
    }
    return types
      .map((type) => (type === "array" ? `${wrapUnion(typeOf(resolve(schema.items)))}[]` : type))
      .join(" | ");
  };

  const toBody = (node: Json | undefined, seen: Json[] = [], withDescription = true): Body => {
    let schema = resolve(node);
    const description = withDescription ? toBlocks(schema.description) : [];
    while (schema.items) schema = resolve(schema.items);
    // A schema that contains itself is shown once.
    const repeated = seen.includes(schema.properties);
    const properties: Json = repeated ? {} : (schema.properties ?? {});
    const path = [...seen, schema.properties];
    return {
      description,
      fields: Object.entries(properties).map(([name, property]) =>
        toField(name, property, schema.required?.includes(name) ?? false, path),
      ),
      choices: (["oneOf", "anyOf"] as const).flatMap((kind) => {
        const options: Json[] = schema[kind] ?? [];
        const names = options.map((option) => option.required?.join(" + "));
        return options.length > 0 && names.every(Boolean) ? [{ kind, names }] : [];
      }),
    };
  };

  const toField = (name: string, node: Json, required: boolean, seen: Json[] = []): Field => {
    const schema = resolve(node);
    return {
      name,
      type: typeOf(schema),
      required,
      constraints: constraintsOf(schema, schema.items ? resolve(schema.items) : {}),
      description: toBlocks(schema.description),
      body: toBody(schema, seen, false),
    };
  };

  const toOperation = (path: string, method: string, shared: Json[], operation: Json): Operation => {
    if (!operation.operationId) throw new Error(`${method} ${path} has no operationId`);
    const codes = errorCodes(operation.description);
    // Codes the introduction gives for a status, e.g. `422 RESULT_TOO_LARGE`, hold everywhere.
    const common = errorCodes(spec.info?.description, true);
    return {
      id: operation.operationId,
      method: method.toUpperCase(),
      path,
      summary: translate(normalize(operation.summary ?? operation.operationId)),
      description: toBlocks(operation.description),
      parameters: [...shared, ...(operation.parameters ?? [])].map((parameter) => {
        const { name, in: location, required, schema, description } = deref(parameter);
        const node = description ? { ...schema, description } : schema;
        return { ...toField(name, node, required ?? false), in: location };
      }),
      request: operation.requestBody ? toBody(jsonSchema(deref(operation.requestBody))) : null,
      responses: Object.entries<Json>(operation.responses ?? {}).map(([status, response]) => ({
        status,
        codes: Number(status) < 400 ? [] : [...new Set([...(codes[status] ?? []), ...(common[status] ?? [])])],
        body:
          Number(status) < 400
            ? toBody(jsonSchema(deref(response)))
            : { description: [], fields: [], choices: [] },
      })),
    };
  };

  const groups = new Map<string, Operation[]>();
  for (const [path, item] of Object.entries<Json>(spec.paths ?? {})) {
    for (const method of HTTP_METHODS.filter((name) => item[name])) {
      const group = path.split("/")[2] ?? "other";
      const operations = groups.get(group) ?? [];
      groups.set(group, [...operations, toOperation(path, method, item.parameters ?? [], item[method])]);
    }
  }

  return {
    intro: toBlocks(spec.info?.description),
    groups: [...groups].map(([id, operations]) => ({ id: `group-${id}`, title: translate(titleOf(id)), operations })),
    missing: [...missing],
  };
}

/** Turns the inline Markdown used in the specification into HTML. */
export function inlineHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

const jsonSchema = (content: Json): Json | undefined => content.content?.["application/json"]?.schema;
export const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const wrapUnion = (type: string) => (type.includes("|") ? `(${type})` : type);
export const titleOf = (segment: string) => (segment[0].toUpperCase() + segment.slice(1)).replaceAll("-", " ");

/** Paragraphs and list items, each joined into one line. */
export function splitBlocks(markdown = ""): { kind: Block["kind"]; text: string }[] {
  return markdown
    .split(/\n\s*\n|\n(?=- )/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) =>
      part.startsWith("- ")
        ? { kind: "item", text: normalize(part.slice(2)) }
        : { kind: "paragraph", text: normalize(part) },
    );
}

/**
 * Error codes by HTTP status, read from a description: `409 ORDER_ALREADY_EXISTS`, or codes that
 * follow a status, as in "`409`: `REFUND_IN_PROGRESS`, `PAYMENT_NOT_REFUNDABLE`".
 */
function errorCodes(markdown = "", onlyPairs = false): Record<string, string[]> {
  const codes: Record<string, string[]> = {};
  let status: string | null = null;
  for (const { text } of splitBlocks(markdown)) {
    for (const [, token] of text.matchAll(/`([^`]+)`/g)) {
      const [, pairStatus, code] = token.match(/^(?:(\d{3})(?: |$))?([A-Z]+(?:_[A-Z]+)+)?$/) ?? [];
      if (pairStatus) status = pairStatus;
      if (code && status && (pairStatus || !onlyPairs)) (codes[status] ??= []).push(code);
    }
    status = null;
  }
  return codes;
}

function constraintsOf(schema: Json, items: Json): Constraint[] {
  const found: [Constraint["kind"], unknown][] = [
    ["format", schema.format ?? items.format],
    ["enum", schema.enum ?? items.enum],
    ["pattern", schema.pattern ?? items.pattern],
    ["default", schema.default],
    ["example", schema.example],
    ["min", schema.minimum],
    ["max", schema.maximum === INT32_MAX ? undefined : schema.maximum],
    ["minLength", schema.minLength === 1 ? undefined : schema.minLength],
    ["maxLength", schema.maxLength],
    ["minItems", schema.minItems],
    ["maxItems", schema.maxItems],
  ];
  return found.flatMap(([kind, value]) =>
    value === undefined ? [] : [{ kind, values: [value].flat().map(String) }],
  );
}
