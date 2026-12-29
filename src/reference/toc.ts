import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import { getReference, type Locale } from "./index";

/** Adds the operations to "On this page": Starlight only sees headings written in Markdown. */
export const onRequest = defineRouteMiddleware((context) => {
  const { entry, locale, toc } = context.locals.starlightRoute;
  if (!toc || !entry.id.endsWith("/reference")) return;
  toc.items.push(
    ...getReference(locale as Locale).groups.map((group) => ({
      depth: 2,
      slug: group.id,
      text: group.title.text,
      children: group.operations.map((operation) => ({
        depth: 3,
        slug: operation.id,
        text: operation.summary.text,
        children: [],
      })),
    })),
  );
});
