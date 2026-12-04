# Configuration reference

**What this is.** Every option of every export of `@exponentialcms/eleventy`, with type, default and an example: the
plugin options, the collection options, the pagination options, the image options, and the arguments of the filters
and the shortcode. **When to use it.** Whenever you set an option.

Quick example, the plugin with every option:

```ts
import { exponentialPlugin, type ExponentialPluginOptions } from '@exponentialcms/eleventy';

const options: ExponentialPluginOptions = {
  client,
  resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}/` : null),
  renderEmbed: (embed) => `<figure data-object="${embed.objectId ?? ''}"></figure>`,
  renderCustom: () => '',
  headingOffset: 1,
  globalData: { site: { document: '{ siteaccess { name rootNodeId } }' } },
};
exponentialPlugin(eleventyConfig, options);
```

## Plugin options (`ExponentialPluginOptions`)

`exponentialPlugin(eleventyConfig, options)` or `eleventyConfig.addPlugin(exponentialPlugin, options)`.

| Option | Type | Default | Description |
|---|---|---|---|
| `client` | `Pick<ExponentialClient, 'request'>` | none | Needed for the shortcode and global data. Without it only the three filters are registered. |
| `resolveLink` | `RenderOptions['resolveLink']` | none | The address of a link into the site (`nodeId`, `objectId`, `urlId`); return `null`/`undefined` to keep only the text. |
| `renderEmbed` | `RenderOptions['renderEmbed']` | none | HTML for an embedded object; without it embeds render nothing. |
| `renderCustom` | `RenderOptions['renderCustom']` | none | HTML for a custom tag; without it the renderer's default. |
| `headingOffset` | `number` | `0` | Added to every heading level (`1`: the first heading of the text is an `h2`, for pages whose `h1` is the title). |
| `globalData` | `Record<string, { document: string; variables?: Record<string, unknown> }>` | `{}` | One global variable per entry, from a query, asked once per build. Needs `client`. |

`resolveLink`, `renderEmbed`, `renderCustom` and `headingOffset` apply to `expRichText`, `expRichTextMarkdown` and
`expNodeRichText` alike. Their exact contracts are in the documentation of `@exponentialcms/richtext`.

## Collection options (`ExponentialCollectionOptions`)

`exponentialCollection(options)`.

| Option | Type | Default | Description |
|---|---|---|---|
| `client` | `Pick<ExponentialClient, 'request'>` | (required) | The client of the build. |
| `parentId` | `number` | (required) | The node the content is below; a positive integer. |
| `selection` | `string` | (required) | The fields of each content. `id`, `remoteId`, `modified`, `location { id }` and `urlAlias` are always read. Checked: unbalanced braces are refused. |
| `classes` | `string[]` | all classes | Only content of these class identifiers. |
| `depth` | `number` | `1` | `1` the children; more the subtree that deep. A positive integer. |
| `language` | `string` | the siteaccess's | The translation to read (`ger-DE`). |
| `pageSize` | `number` | `100` | Items per request; the server caps it at `MaxListLimit` (100). Lower it for rich selections (`COMPLEXITY_LIMIT`). |
| `maxPages` | `number` | `10000` | More pages than this throws. |
| `sortField` | `SortField` | `PATH` | `PATH`, `PUBLISHED`, `MODIFIED`, `SECTION`, `DEPTH`, `CLASS_IDENTIFIER`, `CLASS_NAME`, `PRIORITY`, `NAME`, `NODE_ID`. |
| `sortOrder` | `SortOrder` | `ASC` | `ASC` or `DESC`. |
| `signal` | `AbortSignal` | none | Cancels the walk: passed to every request and checked before each page; an aborted walk throws and returns nothing (`ExponentialAbortError` during a request, the reason between pages). |

```ts
import { exponentialCollection } from '@exponentialcms/eleventy';

exponentialCollection({ client, parentId: 89, selection: 'name', classes: ['ng_article'], depth: 3, sortField: 'PUBLISHED', sortOrder: 'DESC', pageSize: 25 });
```

## Pagination options (`PaginationItemsOptions`)

`paginationItems(nodes, options)`.

| Option | Type | Default | Description |
|---|---|---|---|
| `stripPrefix` | `string` | none | Cut this prefix (made safe like a slug) from every slug: `showcase/` turns `showcase/article-test` into `article-test`. A slug equal to the prefix has none left. |
| `missing` | `'location-id' \| 'skip'` | `'location-id'` | A node without a safe slug gets its location id (or its object id when it has no location), or is left out. |

## Image options (`ImageHtmlOptions`)

`imageHtml(image, alias, options)`, and the third argument of the `expImage` filter.

| Option | Type | Default | Description |
|---|---|---|---|
| `srcSetAliases` | `string[]` | `[]` | Aliases for `srcset`, each with its width. |
| `sizes` | `string` | none | The `sizes` attribute; written only with a `srcset`. |
| `alt` | `string` | none | The alternative text when the image has none (an empty `alt` counts as none). |
| `loading` | `'lazy' \| 'eager'` | `'lazy'` | `eager` for the first image of a page. |
| `class` | `string` | none | The `class` attribute, escaped. |

## Filter and shortcode arguments

| Name | Arguments | Returns |
|---|---|---|
| `expRichText` | `(value: RichTextInput)` | HTML |
| `expRichTextMarkdown` | `(value: RichTextInput)` | Markdown |
| `expImage` | `(image, alias, options?: ImageHtmlOptions)` | an `<img>` or `''` |
| `expNodeRichText` (async shortcode) | `(nodeId: number, className: string, field: string, language?: string)` | HTML |

`RichTextInput` is the XML string, `{ xml }` or a parsed document; `null`/`undefined` render `''`.

## Global data function

`exponentialGlobalData(client, document, variables?)` returns `() => Promise<data>`. It has no options.

## Environment variables

The package reads none. The documents use these names by convention:

| Name | Holds |
|---|---|
| `EXPONENTIAL_URL` | the site address |
| `EXPONENTIAL_API_KEY` | a key, only if the build reads protected content |
| `EXPONENTIAL_WEBHOOK_SECRET` | the secret of the rebuild route ([rebuilds.md](rebuilds.md)) |
| `BUILD_HOOK_URL` | your host's build hook |
