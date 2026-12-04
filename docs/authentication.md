# Authentication

**What this is.** Which credentials an Eleventy build should use against Exponential, and why the generated pages
never contain them. **When to use it.** Before the first build that reads anything beyond public content.

Quick example, a key only when the build environment has one:

```js
// exponential.js
import { apiKey, createClient } from '@exponentialcms/client';
const key = process.env.EXPONENTIAL_API_KEY;
export const client = createClient({ url: process.env.EXPONENTIAL_URL, siteaccess: 'site', ...(key ? { auth: apiKey(key) } : {}) });
```

## The package does no authentication itself

`@exponentialcms/eleventy` sends every request through the client you pass. Signing in is the client's job: see the
authentication guide of `@exponentialcms/client`. This page is about choosing for a static build.

## Choose

| The site shows | Use | Why |
|---|---|---|
| public content only | anonymous (no `auth`) | the build sees exactly what visitors may see |
| content visitors may see, but the build hits the anonymous rate limit | a key whose owner has the role *Anonymous*'s policies | same content, the key's own rate limit (600 per minute) |
| content behind sign-in, published as a static site for a closed audience | a key of a user with exactly those read policies, and access control on the static host | the static files carry the content; protect them where they are served |

A key with more rights than the published site should have is the classic mistake: everything the key may read can
end up in a page.

## Keys in builds

- The key is read at build time, in Node, from the environment. It is never written into a page: templates see only
  the data your queries return.
- Store it as a secret of your CI or host (`EXPONENTIAL_API_KEY`), never in the repository, never in
  `eleventy.config.js`.
- The key needs `graphql:read` only. A build never sends mutations.
- Limit the key to the siteaccess the site reads (`--key-siteaccess`).

## Previews

A static build has no preview mode: drafts are not part of a published site. To show editors drafts, run a dev build
with a key of a user who may read drafts against a separate output folder, or use a server-rendered front end
(`@exponentialcms/node`, a framework package) for previews.
