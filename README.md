# @exponentialcms/eleventy

[![CI](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

[Eleventy](https://www.11ty.dev) 3 integration for the [Exponential CMS](https://github.com/se7enxweb/exponential):
filters for rich text and images, an async shortcode, global data from queries, and collections for `_data` files
that read every page with cursors and fail the build when the walk is incomplete, instead of publishing a site with
pages missing. TypeScript, ESM and CommonJS, Node 20+, no runtime dependencies, no import of `@11ty/eleventy`.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`, `@exponentialcms/richtext`.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

```sh
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy
```

## Quick start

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
  eleventyConfig.addPlugin(exponentialPlugin, {
    client,
    resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}/` : null),
    globalData: { site: { document: '{ siteaccess { name rootNodeId } }' } },
  });
}
```

```js
// _data/articles.js
import { exponentialCollection, paginationItems } from '@exponentialcms/eleventy';
import { client } from '../exponential.js';

const articles = exponentialCollection({
  client,
  parentId: 89,
  classes: ['ng_article'],
  depth: 3,
  selection: 'name ... on ng_article { body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }',
});
export default async () => paginationItems(await articles());
```

```njk
---
pagination: { data: articles, size: 1, alias: article }
permalink: "/{{ article.slug }}/"
---
<h1>{{ article.name }}</h1>
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
{{ article.body | expRichText | safe }}
```

The object literal in the `expImage` call is Nunjucks syntax. Liquid has no object literals in filter arguments: pass
the options from front matter or data instead (`{{ article.image | expImage: "i1200", imageOptions }}` with
`imageOptions` defined in the front matter), and leave out `| safe`, since Liquid does not escape filter output.

## API

| Export | What it does |
|---|---|
| `exponentialPlugin(eleventyConfig, { client?, resolveLink?, renderEmbed?, renderCustom?, headingOffset?, globalData? })` | adds the filters `expRichText`, `expRichTextMarkdown`, `expImage`; with a client the async shortcode `expNodeRichText(nodeId, className, field, language?)` and the global data |
| `exponentialCollection({ client, parentId, selection, classes?, depth?, language?, pageSize?, maxPages?, sortField?, sortOrder? })` | `() => Promise<nodes>` for a `_data` file, on `collectChildren`; always reads `urlAlias`; throws on an incomplete walk |
| `paginationItems(nodes, { stripPrefix?, missing? })` | the nodes with a safe `slug` from `urlAlias`; throws when two nodes get the same slug, and when a node already has a `slug` field (alias it: `contentSlug: slug`) |
| `exponentialGlobalData(client, document, variables?)` | `() => Promise<data>` for `addGlobalData()` or a `_data` file |
| `imageHtml(image, alias, { srcSetAliases?, sizes?, alt?, loading?, class? })` | the `<img>` HTML the `expImage` filter returns |
| `safeSlug(urlAlias)` | safe path segments of a URL alias, or `null` |

## Security

- Rich text is rendered by `@exponentialcms/richtext`: every text and attribute is escaped, and links keep a safe
  scheme only. The filters return HTML, so use `| safe` in Nunjucks; the output is safe to insert.
- `expImage` builds on `imageAttributes()` and escapes every attribute; `javascript:` and `data:` addresses give `''`,
  and `width` / `height` are written only when they are positive whole numbers.
- `expNodeRichText` reads only an own field of the answer, so names such as `constructor` render nothing.
- Values travel as GraphQL variables. The class and field names of `expNodeRichText` must be identifiers, and
  selections are checked with `checkSelection`.
- A walk that cannot reach the end (missing or repeated cursor, `maxPages`, an error) throws, so the build stops
  instead of publishing a partial site.
- Slugs are lower case `a-z 0-9 . _ -` segments, never `.` or `..`, so a permalink cannot leave the output folder.
- Use an anonymous client for public content; an API key belongs in an environment variable of the build only.

## Features

- **Filters** `expRichText` (HTML), `expRichTextMarkdown` and `expImage` (an `<img>` with srcset), every value escaped.
- **An async shortcode** `expNodeRichText` for one rich text field of one node, asked once per build.
- **Global data** from queries, in the plugin options or as `_data` files.
- **Collections** that read every content below a node with cursors and **fail the build** on an incomplete walk.
- **Safe permalinks** from URL aliases, with collision checks.
- No runtime dependency and no import of Eleventy: a structural config type, testable without Eleventy.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| Eleventy | 3.x | no: a stand-in of its config object is |
| Template languages | Nunjucks, Liquid, WebC, JavaScript | no (filters are plain functions) |
| Module formats | ESM and CommonJS, typed | yes (`check:cjs`, `npm pack --dry-run`) |
| Exponential | 6.0 and later, GraphQL API on | daily live integration job |

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, site developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | the first hour |
| [Configuration](docs/configuration.md) | every option |
| [API reference](docs/api-reference.md) | every export, generated |
| [The plugin](docs/plugin.md), [Collections](docs/collections.md), [Pagination and permalinks](docs/pagination-and-permalinks.md), [Templates](docs/templates.md), [Rebuilds](docs/rebuilds.md) | deep dives |
| [Errors](docs/errors-and-retries.md), [Security](docs/security.md), [Performance](docs/performance.md), [Testing](docs/testing.md), [Languages](docs/i18n.md) | guides |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | help |
| [Examples](examples/README.md) | 7 runnable programs |

## Development

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run docs:check && npm run examples
```

See [docs/maintainers.md](docs/maintainers.md).


## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
