# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Added: `exponentialCollection()` takes a `signal`, passed to every request of the walk and checked before each page.
- Updated: The tests use the current client, query and rich text packages, whose Markdown encodes `(` and `)` in link addresses.
- Updated: documentation: a guide per topic, deep dives on the plugin, collections, permalinks, template languages
  and rebuilds, an API reference generated from TSDoc with an example for every export, and 7 runnable examples;
  CI type-checks every code block of the documentation and runs the examples.
- Added: `exponentialPlugin()` with the filters `expRichText`, `expRichTextMarkdown`, `expImage`, the async shortcode
  `expNodeRichText` and global data from queries.
- Added: `exponentialCollection()` for `_data` files, on `collectChildren` (an incomplete walk fails the build).
- Added: `paginationItems()`, `safeSlug()`, `exponentialGlobalData()`, `imageHtml()`.
- Updated: `expImage` writes width and height only as positive whole numbers; `expNodeRichText` reads own fields
  only; `paginationItems()` refuses nodes that already have a `slug` field; the README notes the Liquid syntax;
  `@11ty/eleventy` is an optional peer.
- Updated: the README follows the shared standard of the SDK: install with peers, a type-checked example of the rich text and image output, configuration and errors tables, a runtime table that says what CI really runs (Eleventy itself is replaced by a stand-in), security and related packages.
- Updated: CI runs the release gates as blocking checks.

