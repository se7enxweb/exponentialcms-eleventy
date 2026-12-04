# @exponentialcms/eleventy

[![CI](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-eleventy/actions/workflows/live.yml)

[Eleventy](https://www.11ty.dev) 3 integration for the [Exponential CMS](https://github.com/se7enxweb/exponential):
filters for rich text and images, an async shortcode, global data from queries, and collections for `_data` files
that read every page with cursors and fail the build when the walk is incomplete, instead of publishing a site with
pages missing. TypeScript, ESM and CommonJS, Node 20+, no runtime dependencies, no import of `@11ty/eleventy`.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`, `@exponentialcms/richtext`.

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

More in [docs/guide.md](docs/guide.md).

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
