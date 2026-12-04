# Testing with the mock

**What this is.** How to test an Eleventy site's data files, filters and shortcodes without a running CMS and without
running Eleventy: a mock fetch for the client, and a stand-in for Eleventy's config object. **When to use it.** Unit
tests, CI, and trying the package before you have a site.

Quick example, the filters against a fake config:

```ts
import { exponentialPlugin, type EleventyConfigLike } from '@exponentialcms/eleventy';

const filters = new Map<string, (...args: never[]) => unknown>();
const fake: EleventyConfigLike = { addFilter: (name, callback) => void filters.set(name, callback) };
exponentialPlugin(fake);
const render = filters.get('expRichText') as (xml: string) => string;
console.log(render('<section><paragraph>Hello</paragraph></section>')); // <p>Hello</p>
```

## Two seams

| Seam | Replaces | How |
|---|---|---|
| the client's `fetch` option | the CMS | a function that answers like `/api/graphql` |
| `EleventyConfigLike` | Eleventy | any object with `addFilter`, `addAsyncShortcode`, `addGlobalData` |

The package never imports Eleventy, so a test of your plugin set-up needs no Eleventy at all.

## The mock site

`examples/_mock/site.ts` (copied from `@exponentialcms/client`) answers by operation name, records every request and
sends the server's headers. The two operation names this package sends:

| Operation | Sent by | Variables |
|---|---|---|
| `ExponentialWalkChildren` | `exponentialCollection` | `parentId`, `depth`, `first`, `after`, `sortField`, `sortOrder`, `classes`, `language` |
| `ExponentialEleventyRichText` | `expNodeRichText` | `id`, `language` |

```ts
import { createClient } from '@exponentialcms/client';
import { exponentialCollection } from '@exponentialcms/eleventy';
import { mockSite } from '../examples/_mock/site.js';

const site = mockSite({
  operations: {
    ExponentialWalkChildren: () => ({
      data: { children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ id: 1, remoteId: 'a', modified: null, location: { id: 70 }, urlAlias: 'news/hello', name: 'Hello' }] } },
    }),
  },
});
const testClient = createClient({ url: 'https://test.invalid', fetch: site.fetch });
const nodes = await exponentialCollection({ client: testClient, parentId: 89, selection: 'name' })();
console.log(nodes.length, site.requests[0]?.variables);
```

`examples/_mock/eleventy.ts` has a fuller fake config (`fakeEleventy()`) that calls filters and shortcodes the way
templates do, and a walk handler with real cursors (`walkPage()`).

## What to test in a site

| Test | Why |
|---|---|
| each `_data` file against a mock with two pages | the walk and your mapping |
| a mock that repeats a cursor, and one with `children: null` | that the build fails |
| `paginationItems()` on your real aliases (a fixture) | collisions before they break a deploy |
| `resolveLink` with every kind of link in your content | no link to a 404 |
| one full build against a test site, in CI | what the mock cannot know: the real schema, rights and aliases |

## Failure cases

| To test | Handler returns |
|---|---|
| a parent that cannot be read | `{ data: { children: null } }` |
| a repeated cursor | `pageInfo: { hasNextPage: true, endCursor: 'same' }` on every page |
| a validation error | `{ errors: [{ message: 'x', extensions: { code: 'VALIDATION' } }] }` |
| a node that cannot be read (shortcode) | `{ data: { node: null } }` |
| a network failure | `{ fail: new TypeError('fetch failed') }` |

## Limits of the mock

It does not validate queries against a schema, enforce rights or complexity, or produce real URL aliases. Keep one
build against a real test site in CI.
