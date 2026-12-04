# 06: Pagination and slugs

**Shows:** `paginationItems()`, `PaginationItemsOptions`, `safeSlug()`.

```bash
npm run build && npm run examples -- 06
```

```njk
---
pagination: { data: articles, size: 1, alias: article }
permalink: "/{{ article.slug }}/"
---
```

| Input | `slug` |
|---|---|
| `showcase/Article Test` with `stripPrefix: 'showcase/'` | `article-test` |
| the prefix node itself, the root (`''`), an alias of only `..` | its location id (or left out with `missing: 'skip'`) |
| two nodes that slug the same | throws: the build stops instead of one page overwriting the other |
| a node that already has a `slug` field | throws: alias the field in the selection (`contentSlug: slug`) |
