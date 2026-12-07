# FAQ

**What this is.** Short answers to common questions about `@exponentialcms/eleventy`. **When to use it.** Before
opening an issue.

Quick example: *can I use the filters without the plugin?* Yes, call the functions directly:

```ts
import { toHtml, parseRichText } from '@exponentialcms/richtext';
import { imageHtml } from '@exponentialcms/eleventy';

const html = toHtml(parseRichText('<section><paragraph>Hi</paragraph></section>'));
const img = imageHtml(null, 'i480'); // ''
```

**Does it need Eleventy 3?** It is written and documented for Eleventy 3. It only uses `addFilter`,
`addAsyncShortcode` and `addGlobalData`, which Eleventy 2 also has, but only 3 is supported.

**Does it import `@11ty/eleventy`?** No. The config object is typed structurally (`EleventyConfigLike`).

**Why does the build fail instead of skipping missing content?** A static site built from a partial walk would drop
pages silently. Failing keeps the last good deploy online. You can catch in your own data file when that is what you
want ([errors-and-retries.md](errors-and-retries.md#partial-content-on-purpose)).

**Can I use `walkChildren` directly?** Yes, from `@exponentialcms/query`; `exponentialCollection` is a thin layer that
adds `urlAlias` and returns a function for a `_data` file.

**Does it support Eleventy's collections API (`addCollection`)?** Not directly. Use the data file, or call
`exponentialCollection(...)()` inside your own `addCollection` callback.

**How do I get one page per content?** `paginationItems()` and Eleventy pagination with `size: 1`.

**Can I show drafts?** Not in a published static site. See [authentication.md](authentication.md#previews).

**Why are my slugs empty for Greek or Chinese aliases?** `safeSlug` keeps ASCII only. See
[pagination-and-permalinks.md](pagination-and-permalinks.md#non-latin-sites).

**How do I rebuild on publish?** A webhook and a verifying route: [rebuilds.md](rebuilds.md).

**Is it free?** Yes: MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
