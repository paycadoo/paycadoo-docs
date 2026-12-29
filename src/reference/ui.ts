import type { Constraint } from "./model";

/** Labels around the specification. Texts of the specification are in translations.pl.json. */
const en = {
  client: "Client method",
  parameters: "Parameters",
  request: "Request body",
  responses: "Responses",
  fields: "Response fields",
  required: "required",
  oneOf: "Exactly one is required:",
  anyOf: "At least one is required:",
  in: { path: "in path", query: "in query", header: "header", cookie: "cookie" } as Record<string, string>,
  constraints: {
    format: "format",
    enum: "one of",
    pattern: "pattern",
    default: "default",
    example: "e.g.",
    min: "min.",
    max: "max.",
    minLength: "min. length",
    maxLength: "max. length",
    minItems: "min. items",
    maxItems: "max. items",
  } satisfies Record<Constraint["kind"], string>,
  statuses: {
    "200": "Success",
    "201": "Created",
    "400": "Invalid request",
    "401": "Missing or invalid API key",
    "404": "Not found",
    "409": "Not possible in the current state",
    "422": "Result too large",
    "500": "Unexpected error",
    "502": "Refused or failed at the provider",
  } as Record<string, string>,
};

export type Ui = typeof en;

const pl: Ui = {
  client: "Metoda klienta",
  parameters: "Parametry",
  request: "Treść żądania",
  responses: "Odpowiedzi",
  fields: "Pola odpowiedzi",
  required: "wymagane",
  oneOf: "Wymagane dokładnie jedno:",
  anyOf: "Wymagane co najmniej jedno:",
  in: { path: "w ścieżce", query: "w zapytaniu", header: "nagłówek", cookie: "ciasteczko" },
  constraints: {
    format: "format",
    enum: "jedno z",
    pattern: "wzorzec",
    default: "domyślnie",
    example: "np.",
    min: "min.",
    max: "maks.",
    minLength: "min. długość",
    maxLength: "maks. długość",
    minItems: "min. elementów",
    maxItems: "maks. elementów",
  },
  statuses: {
    "200": "Sukces",
    "201": "Utworzono",
    "400": "Nieprawidłowe żądanie",
    "401": "Brak klucza API albo zły klucz",
    "404": "Nie znaleziono",
    "409": "Niemożliwe w obecnym stanie",
    "422": "Za duży wynik",
    "500": "Nieoczekiwany błąd",
    "502": "Odmowa albo awaria operatora",
  },
};

export const ui = { en, pl };
