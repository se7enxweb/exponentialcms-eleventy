# Performance

**What this is.** What an Eleventy build costs on the CMS side and in the build, and the settings that matter.
**When to use it.** Builds are slow, or you plan a large site.

Quick example, a lean collection: only the fields the page shows, a page size that fits the selection:

```js
export default exponentialCollection({ client, parentId: 89, classes: ['ng_article'], depth: 3, pageSize: 100, selection: 'name body { xml }' });
```

## Requests per build

| Source | Requests |
|---|---|
| a collection | `ceil(nodes / pageSize)` |
| a global data entry | 1 |
| `expNodeRichText` | 1 per distinct node, class, field and language |
| filters | 0 |

A site with 5 000 articles, a menu and a footer shortcode: 50 + 1 + 1 requests.

## The server side

The server reads a page of content in a few SQL statements (batched loading), whatever the page size. Large pages are
cheaper than many small ones, up to the complexity limit (see [collections.md](collections.md#page-size-and-complexity)).

## Rate limits

An anonymous build counts against `RateLimitAnonymous` (120 requests per minute per address). A build of a large site
with many collections can reach it; a key has its own limit (600). The client waits and retries short rate limits by
itself.

## Build time

| Factor | Advice |
|---|---|
| selection size | select only what templates show; rich text `xml` is the largest field |
| images | ask only the aliases the templates use |
| rich text rendering | linear in the text size; a few milliseconds per article |
| sequential pages | a walk is sequential by design (cursors); several collections run as Eleventy loads their data files |

## Memory

Each collection is one array in memory with every selected field, for the whole build. 10 000 articles with a body of
10 KB each are about 100 MB of strings: select less, or split the site into several collections.
