import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";

export const root = fileURLToPath(new URL("../../", import.meta.url));

export const loadSpec = () =>
  parse(readFileSync(new URL("../../openapi/paycadoo-v2.yaml", import.meta.url), "utf8"));

const METHODS = ["get", "post", "put", "patch", "delete"];

/** Follows a `$ref` that points inside the document. */
export const resolveRef = (spec, node) => {
  if (!node?.$ref) return node;
  const { $ref, ...rest } = node;
  const target = $ref
    .slice(2)
    .split("/")
    .reduce((value, key) => value[key.replaceAll("~1", "/").replaceAll("~0", "~")], spec);
  return { ...resolveRef(spec, target), ...rest };
};

/** Every operation with its path as a regular expression and its parameters resolved. */
export const listOperations = (spec) =>
  Object.entries(spec.paths).flatMap(([path, item]) =>
    METHODS.filter((method) => item[method]).map((method) => ({
      id: item[method].operationId,
      method: method.toUpperCase(),
      path,
      pattern: new RegExp(`^${path.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)")}$`),
      parameters: [...(item.parameters ?? []), ...(item[method].parameters ?? [])].map(
        (parameter) => resolveRef(spec, parameter),
      ),
      body: item[method].requestBody?.content["application/json"].schema,
      responses: item[method].responses,
    })),
  );

/** Compiles schemas of the document; `$ref`s inside them keep working. */
export const createValidator = (spec) => {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const compiled = new Map();

  return (schema, value) => {
    const key = JSON.stringify(schema);
    if (!compiled.has(key)) {
      compiled.set(key, ajv.compile({ ...schema, components: spec.components }));
    }
    const validate = compiled.get(key);
    return validate(value)
      ? []
      : validate.errors.map(({ instancePath, message, params }) =>
          `${instancePath || "/"} ${message} ${JSON.stringify(params)}`);
  };
};

const TEXT_BY_FORMAT = {
  uuid: "7b0f1a52-6f0c-4f3e-9f57-3f1d5f2f6a10",
  uri: "https://paywall.example/7b0f1a52",
  email: "buyer@example.com",
  "date-time": "2027-01-15T10:00:00Z",
};

/** The smallest value that matches a response schema. */
export const sample = (spec, schema) => {
  const node = resolveRef(spec, schema);
  if (node.enum) return node.enum[0];
  if ([node.type].flat().includes("null") || !node.type) return null;
  if (node.type === "object") {
    return Object.fromEntries(
      (node.required ?? []).map((name) => [name, sample(spec, node.properties[name])]),
    );
  }
  if (node.type === "array") return [];
  if (node.type === "integer") return node.minimum ?? 100;
  if (node.type === "boolean") return false;
  if (node.pattern === "^[A-Z]{3}$") return "PLN";
  return TEXT_BY_FORMAT[node.format] ?? "text";
};
