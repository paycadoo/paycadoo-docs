import type { APIRoute } from "astro";
import type { Locale } from "~/reference";
import { openApiDocument } from "~/reference/openapi-document";

export const getStaticPaths = () => (["pl", "en"] satisfies Locale[]).map((locale) => ({ params: { locale } }));

export const GET: APIRoute = ({ params }) => Response.json(openApiDocument(params.locale as Locale));
