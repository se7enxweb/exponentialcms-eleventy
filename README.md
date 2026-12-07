# @exponentialcms/eleventy

[![CI](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

[Eleventy](https://www.11ty.dev) 3 integration for the [Exponential CMS](https://github.com/se7enxweb/exponential),
for developers who build static sites from Exponential content: filters for rich text and images, an async shortcode, global data from queries, and collections for `_data` files
that read every page with cursors and fail the build when the walk is incomplete, instead of publishing a site with
pages missing. TypeScript, ESM and CommonJS, Node 20+, no runtime dependencies, no import of `@11ty/eleventy`.

## Install

```bash
npm i @exponentialcms/eleventy @exponentialcms/client @exponentialcms/query @exponentialcms/richtext
```

> Not on npm yet: until the first release, install from GitHub instead:
> `npm i github:se7enxweb/exponentialcms-eleventy github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-richtext`.

Peer dependencies: `@exponentialcms/client` ^1.0.0, `@exponentialcms/query` ^1.0.0, `@exponentialcms/richtext`
^1.0.0, and `@11ty/eleventy` ^3.0.0 (optional: the package never imports it). Exponential 6.0 or later with the
GraphQL API switched on. More: [docs/installation.md](docs/installation.md).

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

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

### Rendering rich text and images

The filters are plain functions over `@exponentialcms/richtext` and `imageAttributes()` of the client, so the same
output is available in JavaScript templates and tests:

```ts
import { toHtml, parseRichText } from '@exponentialcms/richtext';
import { imageHtml } from '@exponentialcms/eleventy';

// what {{ body | expRichText | safe }} writes: escaped HTML, unsafe link addresses dropped
const body = toHtml(parseRichText('<section><paragraph><link href="javascript:alert(1)">Hello</link> <link href="https://exponential.earth/">there</link></paragraph></section>'));
// '<p>Hello <a href="https://exponential.earth/">there</a></p>'

// what {{ image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }} writes
const img = imageHtml(
  { alt: 'The harbour', variations: [{ alias: 'i480', url: '/h-480.jpg', width: 480, height: 320 }, { alias: 'i1200', url: '/h-1200.jpg', width: 1200, height: 800 }] },
  'i1200',
  { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' },
);
// '<img src="/h-1200.jpg" alt="The harbour" width="1200" height="800" srcset="/h-480.jpg 480w, /h-1200.jpg 1200w" sizes="100vw" loading="lazy">'
console.log(body, img);
```

## Features

- **Filters** `expRichText` (HTML), `expRichTextMarkdown` and `expImage` (an `<img>` with srcset), every value escaped.
- **An async shortcode** `expNodeRichText` for one rich text field of one node, asked once per build.
- **Global data** from queries, in the plugin options or as `_data` files.
- **Collections** that read every content below a node with cursors and **fail the build** on an incomplete walk.
- **Safe permalinks** from URL aliases, with collision checks.
- No runtime dependency and no import of Eleventy: a structural config type, testable without Eleventy.

## API reference

Every export with its full TSDoc and a type-checked example: [docs/api-reference.md](docs/api-reference.md).

| Export | What it does |
|---|---|
| `exponentialPlugin(eleventyConfig, { client?, resolveLink?, renderEmbed?, renderCustom?, headingOffset?, globalData? })` | adds the filters `expRichText`, `expRichTextMarkdown`, `expImage`; with a client the async shortcode `expNodeRichText(nodeId, className, field, language?)` and the global data |
| `exponentialCollection({ client, parentId, selection, classes?, depth?, language?, pageSize?, maxPages?, sortField?, sortOrder? })` | `() => Promise<nodes>` for a `_data` file, on `collectChildren`; always reads `urlAlias`; throws on an incomplete walk |
| `paginationItems(nodes, { stripPrefix?, missing? })` | the nodes with a safe `slug` from `urlAlias`; throws when two nodes get the same slug, and when a node already has a `slug` field (alias it: `contentSlug: slug`) |
| `exponentialGlobalData(client, document, variables?)` | `() => Promise<data>` for `addGlobalData()` or a `_data` file |
| `imageHtml(image, alias, { srcSetAliases?, sizes?, alt?, loading?, class? })` | the `<img>` HTML the `expImage` filter returns |
| `safeSlug(urlAlias)` | safe path segments of a URL alias, or `null` |

## Configuration

The options in short; every option with its full description: [docs/configuration.md](docs/configuration.md).

| Function | Option | Type | Default |
|---|---|---|---|
| `exponentialPlugin` | `client` | `Pick<ExponentialClient, 'request'>` | none (only the three filters) |
| `exponentialPlugin` | `resolveLink`, `renderEmbed`, `renderCustom` | `RenderOptions` functions of `@exponentialcms/richtext` | none |
| `exponentialPlugin` | `headingOffset` | `number` | `0` |
| `exponentialPlugin` | `globalData` | `Record<string, { document; variables? }>` | `{}` |
| `exponentialCollection` | `client`, `parentId`, `selection` | client, `number`, `string` | (required) |
| `exponentialCollection` | `classes` | `string[]` | all classes |
| `exponentialCollection` | `depth` | `number` | `1` |
| `exponentialCollection` | `language` | `string` | the siteaccess's |
| `exponentialCollection` | `pageSize`, `maxPages` | `number` | `100`, `10000` |
| `exponentialCollection` | `sortField`, `sortOrder` | `SortField`, `SortOrder` | `PATH`, `ASC` |
| `exponentialCollection` | `signal` | `AbortSignal` | none |
| `paginationItems` | `stripPrefix` | `string` | none |
| `paginationItems` | `missing` | `'location-id' \| 'skip'` | `'location-id'` |
| `imageHtml` / `expImage` | `srcSetAliases` | `string[]` | `[]` |
| `imageHtml` / `expImage` | `sizes`, `alt`, `class` | `string` | none |
| `imageHtml` / `expImage` | `loading` | `'lazy' \| 'eager'` | `'lazy'` |

## Errors

The package defines no error classes; it throws `Error` and `TypeError` with a message that names the cause, and lets
the errors of `@exponentialcms/client` through. A thrown error stops the build, on purpose. More:
[docs/errors-and-retries.md](docs/errors-and-retries.md).

| Error | Thrown by | When |
|---|---|---|
| `TypeError` | `exponentialCollection`, `expNodeRichText` | a bad option or argument (`parentId`, `depth`, `pageSize`, `maxPages`, a node id, a class or field that is not an identifier) |
| `Error` (`exponential: ...`) | `exponentialCollection` | the parent cannot be read, the walk is incomplete (missing or repeated cursor, more than `maxPages` pages, content seen twice) |
| `Error` | `paginationItems` | two nodes get the same slug, or a node already has a `slug` field |
| `Error` (`expNodeRichText: node <id> cannot be read`) | `expNodeRichText` | the node is missing or not readable |
| `XmlParseError` (of `@exponentialcms/richtext`) | `expRichText`, `expRichTextMarkdown` | the stored XML does not parse |
| `ExponentialGraphQLError`, `ExponentialHttpError`, `ExponentialNetworkError` ... (of `@exponentialcms/client`) | every function that asks the site | the request failed |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 | yes | yes |
| Eleventy 3.x | yes | not tested in CI: the tests use a stand-in of its config object (`addFilter`, `addAsyncShortcode`, `addGlobalData`) |
| Nunjucks, Liquid, WebC, JavaScript templates | yes | not tested in CI: the filters are plain functions that return strings |
| Bun, Deno | not a target | no: Eleventy builds run on Node.js |
| ESM and CommonJS | both, typed | yes (`check:cjs`, `npm pack`) |
| Exponential | 6.0 or later, GraphQL API on | yes, in the daily live integration job |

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

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client, `imageAttributes()`, webhooks.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): `collectChildren` and selection checks the collections use.
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text renderer behind the filters.
- [@exponentialcms/vitepress](https://github.com/se7enxweb/exponentialcms-vitepress), [@exponentialcms/docusaurus](https://github.com/se7enxweb/exponentialcms-docusaurus): the same content in other static site generators.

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

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks CI runs:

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
