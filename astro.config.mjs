import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { readFileSync } from "node:fs";
import { codeTheme } from "./src/code-theme.mjs";
import { LANGUAGE_KEY } from "./src/language.mjs";
import { buildReference } from "./src/reference/model.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const specification = read("./openapi/paycadoo-v2.yaml");
const english = buildReference(specification, null);
const polish = buildReference(specification, JSON.parse(read("./src/reference/translations.pl.json")));

/** The operations in the menu, one closed group for each part of the API. */
const operations = english.groups.map((group, index) => ({
  label: group.title.text,
  translations: { pl: polish.groups[index].title.text },
  collapsed: true,
  items: group.operations.map(({ id, method, summary }, position) => ({
    label: summary.text,
    translations: { pl: polish.groups[index].operations[position].summary.text },
    link: `/reference/#${id}`,
    badge: { text: method, class: `verb ${method.toLowerCase()}` },
    attrs: { "data-operation-link": id },
  })),
}));

/** Every page, in reading order. Each slug and link exists in both languages. */
const groups = [
  {
    en: "Start",
    pl: "Start",
    pages: [
      { slug: "index", en: "Introduction", pl: "Wprowadzenie" },
      { slug: "getting-started", en: "Installation and API key", pl: "Instalacja i klucz API" },
      { slug: "first-payment", en: "First payment", pl: "Pierwsza płatność" },
    ],
  },
  {
    en: "Guides",
    pl: "Przewodniki",
    pages: [
      { slug: "webhooks", en: "Notifications", pl: "Powiadomienia" },
      { slug: "refunds", en: "Refunds", pl: "Zwroty" },
      { slug: "subscriptions", en: "Subscriptions", pl: "Subskrypcje" },
      { slug: "vouchers", en: "Vouchers", pl: "Bony" },
      { slug: "errors", en: "Errors and retries", pl: "Błędy i ponawianie" },
    ],
  },
  {
    en: "API",
    pl: "API",
    pages: [
      { slug: "migration", en: "Migration", pl: "Przejście ze starego API" },
      { slug: "reference", en: "API reference", pl: "Opis API" },
    ],
    more: operations,
  },
];

export default defineConfig({
  site: "https://docs.paycadoo.com",
  integrations: [
    starlight({
      title: { en: "Paycadoo Docs", pl: "Dokumentacja Paycadoo" },
      logo: {
        light: "./src/assets/logo-light.svg",
        dark: "./src/assets/logo-dark.svg",
        alt: "Paycadoo",
        replacesTitle: true,
      },
      favicon: "/favicon.svg",
      defaultLocale: "en",
      locales: {
        pl: { label: "Polski", lang: "pl" },
        en: { label: "English", lang: "en" },
      },
      // src/pages/404.astro speaks both languages.
      disable404Route: true,
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/paycadoo" }],
      customCss: [
        "@fontsource-variable/manrope",
        "@fontsource-variable/jetbrains-mono",
        "./src/styles/theme.css",
        "./src/styles/verbs.css",
      ],
      components: { PageTitle: "./src/components/PageTitle.astro" },
      expressiveCode: {
        themes: [codeTheme],
        defaultProps: { wrap: true },
        styleOverrides: {
          borderRadius: "var(--pc-radius-lg)",
          borderColor: "var(--pc-code-line)",
          codeBackground: "var(--pc-code-bg)",
          codePaddingBlock: "1.125rem",
          codePaddingInline: "1.25rem",
          frames: { frameBoxShadowCssValue: "none" },
        },
      },
      sidebar: groups.map(({ en, pl, pages, more = [] }) => ({
        label: en,
        translations: { pl },
        items: [
          ...pages.map(({ en, pl, ...page }) => ({ ...page, label: en, translations: { pl } })),
          ...more,
        ],
      })),
      head: [
        {
          // Remembers the language picked in the switcher for the redirect at "/".
          // Capturing: Starlight leaves the page in its own "change" listener.
          tag: "script",
          content: `document.addEventListener("change", (event) => {
  if (!event.target.closest?.("starlight-lang-select")) return;
  const language = event.target.value.split("/")[1];
  try { localStorage.setItem(${JSON.stringify(LANGUAGE_KEY)}, language); } catch {}
}, true);`,
        },
      ],
    }),
  ],
});
