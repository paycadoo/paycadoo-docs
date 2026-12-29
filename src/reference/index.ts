import source from "../../openapi/paycadoo-v2.yaml?raw";
import { buildReference, type Reference } from "./model";
import polish from "./translations.pl.json";

export type Locale = "pl" | "en";

const references: Record<Locale, Reference> = {
  en: buildReference(source, null),
  pl: buildReference(source, polish),
};

export const getReference = (locale: Locale) => references[locale];
