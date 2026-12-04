# Pagination and permalinks (deep dive)

**What this is.** How `paginationItems()` and `safeSlug()` turn URL aliases into permalinks that are safe as file
paths, and what happens with prefixes, roots, collisions and odd characters. **When to use it.** One page per
content.

Quick example:

```njk
---
pagination: { data: articles, size: 1, alias: article }
permalink: "/{{ article.slug }}/"
---
```

## `safeSlug(urlAlias)`

Each segment of the alias (split on `/` and `\`) is:

1. percent-decoded (a broken escape is kept as it is);
2. Unicode-normalized (NFKD) with accents removed;
3. lower-cased;
4. reduced to `a-z 0-9 . _ -` (every other run of characters becomes `-`, runs of `-` become one);
5. trimmed of leading and trailing `.` and `-`;
6. cut at 100 characters (and trimmed again).

Empty segments disappear, so `.`, `..` and `%2e%2e` vanish. The result is `null` when nothing is left.

| Alias | Slug |
|---|---|
| `Showcase/Article Test` | `showcase/article-test` |
| `../../etc/passwd` | `etc/passwd` |
| `a\b/%2e%2e/c` | `a/b/c` |
| `Café/Crème brûlée` | `cafe/creme-brulee` |
| `news/hello%20world` | `news/hello-world` |
| `''`, `/`, `..` | `null` |
| non-Latin text (`新闻`) | `null` for that segment (no ASCII left) |

A slug can therefore go into a permalink or a file name without leaving the output directory.

## `paginationItems(nodes, options)`

Adds `slug` to every node:

1. `safeSlug(node.urlAlias)`;
2. with `stripPrefix`, the prefix (made safe the same way) is cut: `showcase/article-test` becomes `article-test`;
   the prefix node itself (`showcase`) has nothing left;
3. no slug left: the location id (or the object id without a location), or the node is skipped with
   `missing: 'skip'`.

It throws, failing the build, when:

| Case | Message |
|---|---|
| two nodes get the same slug | `content <a> and <b> would both be published at <slug>` |
| a node already has a field named `slug` | `content <id> has a field named slug ...; alias it in the selection (contentSlug: slug)` |

Two nodes collide when their aliases differ only in what the slug drops (case, accents, punctuation), or when an
object has two locations whose aliases slug the same. Throwing beats one page silently overwriting the other.

## Non-Latin sites

`safeSlug` keeps ASCII only. For a site in Greek, Cyrillic or CJK, most slugs are empty and every page falls back
to its location id. Build permalinks from something else (the location id, or a transliteration of your own) and
do not use `paginationItems()` for them; keep `safeSlug`'s rules (no `.`/`..` segments, no slashes from content) in
whatever you use.

## Links between pages

Rich text links to nodes (`node_id`) go through `resolveLink`. To point them at the permalinks you built, map node
ids to slugs from the same data:

```ts
import { paginationItems } from '@exponentialcms/eleventy';

declare const nodes: { id: number; location: { id: number } | null; urlAlias?: string | null }[];
const items = paginationItems(nodes);
const byNode = new Map(items.flatMap((i) => (i.location ? [[i.location.id, `/${i.slug}/`] as const] : [])));
const resolveLink = (link: { nodeId?: number }) => (link.nodeId ? byNode.get(link.nodeId) ?? null : null);
```
