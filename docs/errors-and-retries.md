# Errors and retries

**What this is.** Every error this package throws or lets through, what it means for the build, and where retries
happen. **When to use it.** A build failed and you want to know why, or you want to decide which failures should stop
a build.

Quick example: a failed build ends with the error of this package in its message, roughly like this (the exact framing is Eleventy's):

```text
[11ty] Problem writing Eleventy templates:
[11ty] exponential: more than 2 pages below node 89 (via Error)
```

## The rule

Everything that would make the site incomplete **throws**, and the thrown error fails the Eleventy build. The last
good deploy stays online. Nothing is caught and turned into an empty page.

## Errors of this package

| Thrown by | Error | Cause | Fix |
|---|---|---|---|
| `exponentialCollection` | `TypeError: parentId is a node id (a positive integer)` (and the same for `depth`, `pageSize`, `maxPages`) | a bad option | fix the option |
| `exponentialCollection` | `exponential: node <id> cannot be read` | the parent is missing, hidden or not readable | check the id and the client's rights |
| `exponentialCollection` | `... no nodes or no pageInfo`, `... gave no cursor`, `... repeated the cursor`, `... does not say whether there is a next one` | the server's answer is broken (a proxy, a cache, an old server) | look at the answer with `curl`; report with the request id |
| `exponentialCollection` | `content <id> came twice at the same place (the tree changed during the walk)` | editors moved content during the build | build again |
| `exponentialCollection` | `more than <n> pages below node <id>` | more content than `maxPages * pageSize` | raise `maxPages` |
| `exponentialCollection` | a selection error | unbalanced braces in `selection` | fix the selection |
| `paginationItems` | `content <a> and <b> would both be published at <slug>` | two aliases slug the same | change an alias, or build permalinks yourself |
| `paginationItems` | `content <id> has a field named slug ...` | your selection has `slug` | alias it: `contentSlug: slug` |
| `expNodeRichText` | `TypeError: ... the node id is a positive integer` / `... the class and the field are identifiers` | bad shortcode arguments | fix the template |
| `expNodeRichText` | `expNodeRichText: node <id> cannot be read` | the node is missing or not readable | check the id |
| `expRichText`, `expRichTextMarkdown` | a parse error of `@exponentialcms/richtext` | the XML is not valid | report the content id |

## Errors of the client

Every request goes through `@exponentialcms/client`. Its errors pass through unchanged and fail the build:

| Error | Typical cause in a build |
|---|---|
| `ExponentialGraphQLError` with `VALIDATION` | a field in a selection or query that the schema does not have (classes changed; compare `schemaHash`) |
| `ExponentialGraphQLError` with `COMPLEXITY_LIMIT` | `pageSize` too large for the selection |
| `ExponentialGraphQLError` with `BAD_USER_INPUT` | an image alias the server does not know |
| `ExponentialHttpError` 404 / `DISABLED` | the API is off in that siteaccess |
| `ExponentialRateLimitError` | many requests from one address; use a key |
| `ExponentialShieldChallengeError` | the request shield wants a browser check; exempt `/api/**` |
| `ExponentialNetworkError`, `ExponentialTimeoutError` | the site is unreachable from the build machine |

## Retries

This package retries nothing itself. The client retries **queries** on network errors, timeouts, 502/503/504 and short
rate limits (3 attempts by default, with backoff). A build that should ride out a CMS deploy can raise them:

```ts
import { createClient } from '@exponentialcms/client';

export const buildClient = createClient({ url: 'https://www.example.com', retry: { attempts: 6, baseDelayMs: 500, maxDelayMs: 8_000 } });
```

A failed shortcode request is not cached, so a later call to the same shortcode asks again within the same build.

## Partial content on purpose

If a section of the site may be missing without failing the build (a "latest news" box), catch in your own `_data`
file and return a fallback, knowingly:

```ts
import { exponentialCollection } from '@exponentialcms/eleventy';

const news = exponentialCollection({ client, parentId: 120, selection: 'name' });
export default async () => {
  try {
    return await news();
  } catch (error) {
    console.warn('news box left empty:', error);
    return [];
  }
};
```
