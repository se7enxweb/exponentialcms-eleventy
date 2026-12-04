# Guide: Exponential with Eleventy 3

**What this is.** A one-page tour of the package: set-up, the plugin, collections, pagination, rebuilds. **When to
use it.** A quick overview; every topic has its own deep page (see [README.md](README.md)).

Quick example:

```js
// eleventy.config.js
import { exponentialPlugin } from '@exponentialcms/eleventy';
import { client } from './exponential.js';
export default (eleventyConfig) => eleventyConfig.addPlugin(exponentialPlugin, { client, headingOffset: 1 });
```

## Setup

One client per site and siteaccess, in a module of its own so the config and the `_data` files share it:

```js
// exponential.js
import { apiKey, createClient } from '@exponentialcms/client';
const key = process.env.EXPONENTIAL_API_KEY;
export const client = createClient({ url: process.env.EXPONENTIAL_URL, siteaccess: 'site', ...(key ? { auth: apiKey(key) } : {}) });
```

Public content needs no key. A key (for protected content) comes from the build's environment, never from a file in
the repository; the key never reaches the generated pages.

## The plugin

```js
eleventyConfig.addPlugin(exponentialPlugin, { client, resolveLink, headingOffset: 1 });
```

- `expRichText` takes the XML, a RichText field (`{ xml }`) or a parsed document and returns HTML.
- `expRichTextMarkdown` returns Markdown (for feeds or a `.md` output).
- `expImage(image, alias, options)` returns an `<img>` with width, height, srcset and sizes. Ask for the aliases in
  the selection: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
- `expNodeRichText(nodeId, className, field, language?)` is an async shortcode that reads one rich text field; it is
  asked once per node, field and language in a build.

Nunjucks escapes the output of filters: add `| safe` after `expRichText` and `expImage`. Liquid and WebC do not.

### Links and embeds

Links into the site (`node_id`, `object_id`, `url_id`) need `resolveLink`. Without it a link keeps its text and loses
its address. Embedded objects need `renderEmbed` (return escaped HTML, or `null` to leave them out).

## Collections

`exponentialCollection()` returns a function for a `_data` file: Eleventy calls it once per build. It reads every
page of the walk (`walkChildren` of `@exponentialcms/query`), and throws when it cannot reach the end: a page without
a cursor, a repeated cursor, more than `maxPages` pages, a network error. The build fails then. That is on purpose:
publishing the half of a site that was read would remove the other half from the web.

The selection is GraphQL fields; class-specific fields go into inline fragments:

```js
selection: 'name ... on ng_article { body { xml } } ... on ng_blog_post { body { xml } }'
```

`id`, `remoteId`, `modified`, `location { id }` and `urlAlias` are always read.

### Permalinks

`paginationItems(nodes)` adds a `slug` made of safe segments of the URL alias (`Showcase/Article Test` ->
`showcase/article-test`). Content below a folder can lose its prefix (`stripPrefix: 'showcase/'`). A node without an
alias (the root) gets its location id, or is left out with `missing: 'skip'`. Two nodes with the same slug stop the
build with a message naming both.

## Global data

```js
eleventyConfig.addPlugin(exponentialPlugin, { client, globalData: { menu: { document: 'query ($id: Int!) { children(parentId: $id) { nodes { name urlAlias } } }', variables: { id: 89 } } } });
```

or in `_data/menu.js`: `export default exponentialGlobalData(client, document, variables)`.

## Revalidation with webhooks

A static site is rebuilt, not revalidated. Point the site's webhook at a small function of your host (Netlify, a
GitHub Action dispatch, a server of yours) that checks the signature with `createWebhookReceiver()` of the client and
starts a build. Read the body raw: a parsed and re-serialized body breaks the signature.

```js
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';
const receive = createWebhookReceiver({ secret: process.env.EXPONENTIAL_WEBHOOK_SECRET, invalidate: () => startBuild() });
export default async (request) => webhookResponse(await receive(request));
```

## Troubleshooting

- "node ... cannot be read": the parent id does not exist in the siteaccess, or the anonymous user may not read it.
- "repeated the cursor" or "more than N pages": the tree changed during the walk, or `maxPages` is too low; run the
  build again or raise `maxPages`.
- "would both be published at": two aliases normalize to the same slug; rename one in Exponential.
- Rich text shows as escaped HTML: add `| safe` (Nunjucks).
- `Cannot query field "body" on type "Content"`: put class fields into an inline fragment (`... on ng_article { }`).
