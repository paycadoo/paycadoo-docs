# paycadoo-docs

Static documentation site (Astro + Starlight) for docs.paycadoo.com, served as plain files by a
Cloudflare Worker. Quick check of everything: `npm run check`.

- **This repository is public.** No keys, internal or dev addresses, customer names, names of private
  repositories or links to internal tools, also in commits and pull requests. CI runs only on
  `ubuntu-latest`, never on a self-hosted runner.
- Pages: `src/content/docs/pl/<slug>.mdx` and `src/content/docs/en/<slug>.mdx`, the same slugs in both.
  A new slug also goes to a group in `astro.config.mjs`.
- Code samples are files: `examples/<id>/example.js` (ESM) and `example.php` (PHP 7.4), shown with
  `<Example id="<id>" />`. No `js`, `ts` or `php` blocks in the pages; `json`, `text` and `bash` are fine.
- The operation list is built from `openapi/paycadoo-v2.yaml`. Do not edit that file by hand. After an
  update, `npm test` names the missing Polish texts (`src/reference/translations.pl.json`, keyed by the
  English text) and client methods (`src/reference/client-methods.ts`).
- Document only what the API and the clients do today.
- Code, comments, commits and test names are in English.
- Packages come from npmjs only, in exact versions.
