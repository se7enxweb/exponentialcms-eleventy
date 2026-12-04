# Getting started

**What this is.** A guided first hour with `@exponentialcms/eleventy`: from an empty Eleventy 3 site to pages built
from Exponential content, with rich text, images, global data and one page per article. **When to use it.** You know
Eleventy and have an Exponential site, or want to try with the mock of the examples.

Quick example, the three files of a site:

```js
// exponential.js
import { createClient } from '@exponentialcms/client';
export const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
```

```js
// eleventy.config.js
import { exponentialPlugin } from '@exponentialcms/eleventy';
import { client } from './exponential.js';
export default function (eleventyConfig) {
  eleventyConfig.addPlugin(exponentialPlugin, { client });
}
```

```js
// _data/articles.js
import { exponentialCollection, paginationItems } from '@exponentialcms/eleventy';
import { client } from '../exponential.js';
const articles = exponentialCollection({ client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name body { xml }' });
export default async () => paginationItems(await articles());
```

## Before you start

| You need | Why | Check |
|---|---|---|
| Node.js 20 or later | the package and Eleventy 3 | `node --version` |
| Eleventy 3 | the site generator | `npx @11ty/eleventy --version` |
| An Exponential 6 site with the GraphQL API on | the content | `curl -s https://<host>/api/graphql -H 'Content-Type: application/json' -d '{"query":"{siteaccess{name}}"}'` |
| The id of the node your content is below | `parentId` of a collection | the node id in the administration, or `{ node(urlAlias: "news") { location { id } } }` |

## Step 1: install

```bash
npm install @11ty/eleventy @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy
```

The three `@exponentialcms/*` packages besides this one are peers: you install them, so your site decides their
versions. Details: [installation.md](installation.md).

## Step 2: one client

Put the client in a module of its own, so the config and every `_data` file share it:

```js
// exponential.js
import { apiKey, createClient } from '@exponentialcms/client';
const key = process.env.EXPONENTIAL_API_KEY;
export const client = createClient({
  url: process.env.EXPONENTIAL_URL ?? 'https://www.example.com',
  siteaccess: 'site',
  ...(key ? { auth: apiKey(key) } : {}),
});
```

Public content needs no key. If you use one, it comes from the build's environment and never reaches the generated
pages.

## Step 3: the plugin

```js
// eleventy.config.js
import { exponentialPlugin } from '@exponentialcms/eleventy';
import { client } from './exponential.js';

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(exponentialPlugin, {
    client,
    resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}/` : null),
    headingOffset: 1,
    globalData: { site: { document: '{ siteaccess { name rootNodeId } }' } },
  });
}
```

Now every template has the filters `expRichText`, `expRichTextMarkdown` and `expImage`, the shortcode
`expNodeRichText`, and the variable `site`.

## Step 4: a collection

```js
// _data/articles.js
import { exponentialCollection, paginationItems } from '@exponentialcms/eleventy';
import { client } from '../exponential.js';

const articles = exponentialCollection({
  client,
  parentId: 89,
  classes: ['ng_article'],
  depth: 3,
  selection: 'name published ... on ng_article { body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }',
});
export default async () => paginationItems(await articles(), { stripPrefix: 'showcase/' });
```

The collection reads **every** article below node 89, page by page. If it cannot read to the end, the build fails:
you never publish a site with articles missing.

## Step 5: one page per article

```njk
---
pagination: { data: articles, size: 1, alias: article }
permalink: "/{{ article.slug }}/"
---
<h1>{{ article.name }}</h1>
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
{{ article.body | expRichText | safe }}
```

`slug` comes from the article's URL alias, made safe for a file path.

## Step 6: build

```bash
EXPONENTIAL_URL=https://www.example.com npx @11ty/eleventy
```

## Step 7: rebuild when content changes

A static site shows the content of its last build. Rebuild when Exponential publishes: a webhook to your host's
build hook, through a small verifying route. See [rebuilds.md](rebuilds.md).

## Where next

| You want to | Read |
|---|---|
| every filter, the shortcode and global data in depth | [plugin.md](plugin.md) |
| collections, page sizes, failures | [collections.md](collections.md) |
| slugs and permalinks | [pagination-and-permalinks.md](pagination-and-permalinks.md) |
| Nunjucks, Liquid, WebC differences | [templates.md](templates.md) |
| every option | [configuration.md](configuration.md) |
| test your data files without a site | [testing.md](testing.md) |
