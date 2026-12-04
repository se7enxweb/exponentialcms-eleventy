# The plugin (deep dive)

**What this is.** Everything `exponentialPlugin` registers: the filters `expRichText`, `expRichTextMarkdown` and
`expImage`, the async shortcode `expNodeRichText`, and global data; how each behaves on every input; and how they
cache. **When to use it.** Writing templates, or debugging what a filter returns.

Quick example:

```njk
<h1>{{ article.name }}</h1>
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
{{ article.body | expRichText | safe }}
{% expNodeRichText 215, "ng_article", "body" %}
<footer>{{ site.siteaccess.name }}</footer>
```

## What is registered

| Name | Kind | Needs `client` | Registered with |
|---|---|---|---|
| `expRichText` | filter | no | `addFilter` |
| `expRichTextMarkdown` | filter | no | `addFilter` |
| `expImage` | filter | no | `addFilter` |
| `expNodeRichText` | async shortcode | yes | `addAsyncShortcode` (skipped when the config has none) |
| one global per `globalData` entry | global data | yes | `addGlobalData` (skipped when the config has none) |

The plugin only calls these three methods. Any object with them works (`EleventyConfigLike`), which is how the
examples and tests run without Eleventy.

## `expRichText`

Rich text (`ezxmltext`) to HTML, with `@exponentialcms/richtext`.

| Input | Output |
|---|---|
| the XML string | HTML |
| `{ xml: '...' }` (a `RichText` field of an answer) | HTML |
| `{ xml: null }` | `''` |
| a document from `parseRichText()` | HTML |
| `null`, `undefined`, `''` | `''` |
| XML that does not parse | the error of `parseRichText()`: the build fails |

What the renderer guarantees: every text and attribute is escaped; links keep an address only when it is `http(s):`,
`mailto:`, `tel:` or a path (anything else renders the text without a link); links into the site
(`node_id`, `object_id`, `url_id`) go through `resolveLink`; headings shift by `headingOffset` (never past `h6`);
embedded objects render through `renderEmbed` (nothing without it).

Ask the query for `xml`: `body { xml }`. The `html` field of `RichText` is the server's rendering, which this
package does not use.

## `expRichTextMarkdown`

The same input, rendered as Markdown: for feeds, `.md` output or search indexes. Markdown special characters in text
are escaped; link addresses are percent-encoded where Markdown would break on them (with a current
`@exponentialcms/richtext`). Tables, embeds and custom tags have reduced Markdown forms; see the documentation of
`@exponentialcms/richtext`.

## `expImage`

`expImage(image, alias, options?)` is `imageHtml()`: an `<img>` of one alias, or `''`.

```njk
{{ article.image | expImage("i1200") | safe }}
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "(min-width: 60em) 50vw, 100vw", loading: "eager", class: "hero" }) | safe }}
```

Output attributes, in order: `src`, `alt`, `width`, `height` (positive whole numbers only), `srcset`, `sizes` (only
with a srcset), `loading` (`lazy` unless `eager`), `class`. Every value is escaped. An alias that was not asked for,
an address that is not `http(s):` or a site path, or no image at all gives `''`, so the template prints nothing.

Ask the query for the aliases you use: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
An alias the server does not know is a `BAD_USER_INPUT` error of the query.

## `expNodeRichText`

An async shortcode that reads one rich text field of one node and renders it, for content outside the page's data
(a shared footer text, a legal notice):

```njk
{% expNodeRichText 215, "ng_article", "body" %}
{% expNodeRichText 215, "ng_article", "body", "ger-DE" %}
```

The query it sends:

```graphql
query ExponentialEleventyRichText($id: Int, $language: String) { node(id: $id, language: $language) { ... on ng_article { body { xml } } } }
```

| Rule | Why |
|---|---|
| `nodeId` must be a positive integer, else `TypeError` | it is the node id |
| `className` and `field` must match `[A-Za-z_][A-Za-z0-9_]*`, else `TypeError` | they are written into the query; values never are |
| a node that cannot be read throws `expNodeRichText: node <id> cannot be read` | the build fails instead of printing nothing |
| a node of another class renders `''` | the fragment does not apply |
| only an own field of the answer is rendered | a field named `constructor` or `__proto__` renders nothing |
| an empty `language` is not sent | the siteaccess's language is used |

**Caching.** One request per node, class, field and language, for as long as the plugin registration lives (one
build). The cache holds the promise, so concurrent calls share one request. A failed request is removed from the
cache, so the next call asks again.

In `--serve` mode the cache lives as long as Eleventy keeps the plugin's registration. If edited content does not
appear on a rebuild, restart the dev server.

## Global data

```js
eleventyConfig.addPlugin(exponentialPlugin, {
  client,
  globalData: {
    site: { document: '{ siteaccess { name rootNodeId } }' },
    menu: { document: 'query ($p: Int!) { children(parentId: $p) { nodes { name url } } }', variables: { p: 2 } },
  },
});
```

Each entry becomes `addGlobalData(name, () => client.request(document, variables))`: Eleventy calls the function
when it builds its data cascade, and the variable holds the query's `data`. The same is available for a `_data` file
as `exponentialGlobalData(client, document, variables)`.

## Options shared by the renderers

`resolveLink`, `renderEmbed`, `renderCustom` and `headingOffset` are passed to every render the plugin does. A
common `resolveLink`:

```ts
import type { ExponentialPluginOptions } from '@exponentialcms/eleventy';

const links = new Map<number, string>([[5, '/guide/'], [60, '/about/']]); // node id -> permalink, from your data
const resolveLink: ExponentialPluginOptions['resolveLink'] = (link) => (link.nodeId ? links.get(link.nodeId) ?? null : null);
```

Return `null` for a link you cannot place: its text stays, without a link, rather than pointing at a 404.
