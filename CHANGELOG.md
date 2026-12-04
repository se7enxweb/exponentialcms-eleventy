# Changelog

## 1.0.0 (not released yet)

- Added: `exponentialPlugin()` with the filters `expRichText`, `expRichTextMarkdown`, `expImage`, the async shortcode
  `expNodeRichText` and global data from queries.
- Added: `exponentialCollection()` for `_data` files, on `collectChildren` (an incomplete walk fails the build).
- Added: `paginationItems()`, `safeSlug()`, `exponentialGlobalData()`, `imageHtml()`.
- Updated: `expImage` writes width and height only as positive whole numbers; `expNodeRichText` reads own fields
  only; `paginationItems()` refuses nodes that already have a `slug` field; the README notes the Liquid syntax;
  `@11ty/eleventy` is an optional peer.
