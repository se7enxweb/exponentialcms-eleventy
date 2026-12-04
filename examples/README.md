# Examples

**What this is.** Runnable programs that cover every export of `@exponentialcms/eleventy`, each asserting what it
does, run in CI against the mock site of `_mock/site.ts` and a stand-in for Eleventy's config object
(`_mock/eleventy.ts`). **When to use it.** Copy the one closest to your need.

Quick example, run them all:

```bash
npm ci && npm run build && npm run examples
```

| # | Example | Shows |
|---|---|---|
| 01 | [plugin-filters](01-plugin-filters/) | `exponentialPlugin`, `EleventyConfigLike`, `RichTextInput`, `expRichText`, `expRichTextMarkdown` |
| 02 | [images](02-images/) | `imageHtml`, `ImageHtmlOptions`, `expImage` |
| 03 | [node-rich-text-shortcode](03-node-rich-text-shortcode/) | `expNodeRichText`: caching, languages, refusals |
| 04 | [global-data](04-global-data/) | `exponentialGlobalData`, the `globalData` option |
| 05 | [collections](05-collections/) | `exponentialCollection`, `ExponentialCollectionOptions`, `CollectionNode`, every failure of a walk |
| 06 | [pagination-and-slugs](06-pagination-and-slugs/) | `paginationItems`, `PaginationItemsOptions`, `safeSlug` |
| 07 | [a-whole-build](07-a-whole-build/) | everything together, writing files |

Eleventy itself is not installed here: the package talks to Eleventy only through `EleventyConfigLike`, so the
stand-in exercises the same calls. To try one against a real site, replace `fetch: site.fetch` by nothing and set
`url` to your site.
