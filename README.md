# paycadoo-docs

Source of the [Paycadoo](https://paycadoo.com) developer documentation: how to take payments with the
JavaScript and PHP clients of the Paycadoo API v2.

The clients live in [paycadoo-js](https://github.com/paycadoo/paycadoo-js) and
[paycadoo-php](https://github.com/paycadoo/paycadoo-php).

## Run it

Node.js 22.18 or newer.

```bash
npm ci
npm run dev       # http://localhost:4321
npm run check     # tests, types and the build with its checks
```

`npm run build` writes the site to `dist/` and fails when an API operation is missing from the operation
list, a page has no version in the other language, an internal link is dead, or an example lacks its
JavaScript or PHP version. Search works only in the built site: `npm run build && npx wrangler dev`.

## Add an example

1. Create `examples/<id>/example.js` and `examples/<id>/example.php` (PHP 7.4 syntax).
2. Show it on the page in both languages, `src/content/docs/pl/` and `src/content/docs/en/`:

   ```mdx
   import Example from "~/components/Example.astro";

   <Example id="<id>" />
   ```

The samples in the API reference are `examples/api-<operationId>/`, one short request each. They appear next to
the operation by themselves; cURL comes from the specification.

## Refresh the API specification

```bash
npm run fetch-openapi
npm test
```

The first command replaces `openapi/paycadoo-v2.yaml` with the document served by the API. New operations
appear on the page by themselves. The tests then name what to add: Polish texts in
`src/reference/translations.pl.json`, client methods in `src/reference/client-methods.ts`
and samples in `examples/api-<operationId>/`.

The API reference (`/pl/reference/`, `/en/reference/`) is [Scalar](https://github.com/scalar/scalar) over the
same document. It only shows the API: sending requests is off and the CSP in `public/_headers` blocks it.
Scalar has no Polish, its labels are in `src/reference/scalar-texts.pl.ts`; check them after an update.

## Publish

The site is a Cloudflare Worker with static files and no code (`wrangler.jsonc`). Set
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the environment, then:

```bash
npm run check
npx wrangler deploy
```

This updates the `workers.dev` address of the Worker, which search engines are told not to index. The
domain docs.paycadoo.com is attached to the Worker once, by hand, in the Cloudflare dashboard.

## Roll back

- A bad version: `npx wrangler rollback` brings back the previous one.
- The whole site: detach docs.paycadoo.com from the Worker in the Cloudflare dashboard.

## License

[MIT](LICENSE)
