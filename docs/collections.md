# Collections (deep dive)

**What this is.** How `exponentialCollection()` reads every content below a node for a `_data` file, what it sends,
how big pages may be, and every way it fails. **When to use it.** Any list of content in a static build.

Quick example:

```js
// _data/articles.js
import { exponentialCollection } from '@exponentialcms/eleventy';
import { client } from '../exponential.js';
export default exponentialCollection({ client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name body { xml }' });
```

## What it returns

A function: Eleventy calls the default export of a `_data` file and awaits it. The function walks the content with
`collectChildren()` of `@exponentialcms/query` and resolves to an array of nodes. Each node has:

| Field | From |
|---|---|
| `id` | the content object id |
| `remoteId` | the object's remote id |
| `modified` | ISO 8601, or `null` |
| `location` | `{ id }` of the location it was reached at, or `null` |
| `urlAlias` | the location's URL alias (always added to your selection) |
| your selection | whatever you asked for |

Content of several locations below the node comes once per location (with each location's `urlAlias`).

## The query

```graphql
query ExponentialWalkChildren($parentId: Int!, $classes: [String!], $depth: Int, $first: Int, $after: String, $language: String, $sortField: ContentSortField, $sortOrder: SortOrder) {
  children(parentId: $parentId, classes: $classes, depth: $depth, first: $first, after: $after, language: $language, sortField: $sortField, sortOrder: $sortOrder) {
    pageInfo { hasNextPage endCursor }
    nodes { id remoteId modified location { id } <selection> urlAlias }
  }
}
```

It is sent once per page; `after` is the previous page's `endCursor`. The default order is `PATH ASC` (the tree's
order), which keeps cursors stable while the walk runs.

## Selections

The selection is GraphQL fields as text. Use inline fragments for fields of a class:

```js
const selection = 'name published ... on ng_article { title intro { xml } body { xml } image { alt variations(aliases: ["i480"]) { alias url width height } } }';
```

It is checked before the first request: unbalanced braces are refused, so a selection cannot close the `nodes`
block. The check counts braces; it does not validate fields, which the server does (`VALIDATION`). Treat the
selection as code: never build it from input.

## Page size and complexity

`pageSize` (default 100) is `first` of every request. The server caps a page at `MaxListLimit` (100) and refuses
queries above `MaxComplexity` (1000): every field counts 1, and a list counts its `first` times the fields below it.

| Selection | Fields per node (about) | Largest safe `pageSize` (about) |
|---|---|---|
| `name` | 6 | 100 |
| `name body { xml }` | 8 | 100 |
| `name ... on ng_article { title intro { xml } body { xml } image { alt variations { alias url width height } } }` | 16 | 50 |
| the above plus a relation list with 5 fields each | 30+ | 25 |

A `COMPLEXITY_LIMIT` error fails the build at the first page: lower `pageSize`.

## Failure is the point

| Situation | Error |
|---|---|
| `parentId`, `depth`, `pageSize` or `maxPages` is not a positive integer | `TypeError` before any request |
| the parent cannot be read (missing, hidden, no rights) | `exponential: node <id> cannot be read` |
| a page without `nodes` or `pageInfo` | `a page of the walk has no nodes or no pageInfo` |
| `hasNextPage` true without a cursor | `the server said there is a next page but gave no cursor` |
| a cursor seen before | `the server repeated the cursor <c>` |
| the same node twice at the same location | `content <id> came twice at the same place (the tree changed during the walk)` |
| more than `maxPages` pages | `more than <n> pages below node <id>` |
| a request failure | the client's error, after its retries |

Each error fails the Eleventy build. A static site built from half a walk would silently drop pages (and with a
deploy that removes old files, take them offline); failing keeps the last good deploy online.

## Cancelling a walk

Pass `signal` to stop a walk: it goes to every request, so a request in flight stops too, and it is checked before
each page. An abort during a request throws the client's `ExponentialAbortError` (its `cause` is the signal's
reason); an abort between pages throws the reason itself. Either way the walk returns nothing, so no partial
collection reaches the build.

```ts
import { exponentialCollection } from '@exponentialcms/eleventy';

// a build that must not hang on a slow site: give up after two minutes
export default exponentialCollection({ client, parentId: 89, selection: 'name', signal: AbortSignal.timeout(120_000) });
```

## Limits

- Every page is a separate request; 10 000 articles at 100 per page are 100 requests. Use a key for the build if the
  anonymous rate limit (120 per minute per address) is in the way.
- The array is held in memory with every selected field. For very large sites, select only what pages show.
