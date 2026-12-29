import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { codeTheme } from "./src/code-theme.mjs";
import { LANGUAGE_KEY } from "./src/language.mjs";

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
      { slug: "reference", en: "API operations", pl: "Lista operacji API" },
      { link: "/api/", en: "Interactive API reference", pl: "Interaktywny opis API" },
    ],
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
      ],
      routeMiddleware: "./src/reference/toc.ts",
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
      sidebar: groups.map(({ en, pl, pages }) => ({
        label: en,
        translations: { pl },
        items: pages.map(({ en, pl, ...page }) => ({ ...page, label: en, translations: { pl } })),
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
