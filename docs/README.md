# Documentation of @exponentialcms/eleventy

**What this is.** The map of every page about `@exponentialcms/eleventy`, the Eleventy 3 integration for Exponential,
with reading paths per reader. **When to use it.** Start here.

Quick example:

```js
// eleventy.config.js
import { exponentialPlugin } from '@exponentialcms/eleventy';
import { client } from './exponential.js';
export default (eleventyConfig) => eleventyConfig.addPlugin(exponentialPlugin, { client });
```

## Start here

| You are | Read, in this order |
|---|---|
| **new** to Exponential or this package | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples](../examples/README.md), [glossary.md](glossary.md) |
| **a site developer** | [plugin.md](plugin.md), [collections.md](collections.md), [pagination-and-permalinks.md](pagination-and-permalinks.md), [templates.md](templates.md), [i18n.md](i18n.md), [testing.md](testing.md) |
| **operations** (builds, deploys, the CMS) | [rebuilds.md](rebuilds.md), [authentication.md](authentication.md), [security.md](security.md), [performance.md](performance.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md) |

## All pages

| Page | Covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour |
| [installation.md](installation.md) | package managers, peers, runtimes, module formats |
| [configuration.md](configuration.md) | every option, with type, default and example |
| [api-reference.md](api-reference.md) | every export, generated from TSDoc |
| [guide.md](guide.md) | a one-page tour |
| [plugin.md](plugin.md) | filters, shortcode, global data in depth |
| [collections.md](collections.md) | the cursor walk, page sizes, failures |
| [pagination-and-permalinks.md](pagination-and-permalinks.md) | slugs and permalinks |
| [templates.md](templates.md) | Nunjucks, Liquid, WebC, JavaScript templates |
| [rebuilds.md](rebuilds.md) | rebuilding on publish |
| [authentication.md](authentication.md) | credentials for builds |
| [errors-and-retries.md](errors-and-retries.md) | every error |
| [caching.md](caching.md) | what is cached, and the site as the cache |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | SSG, SSR, edge, browser |
| [i18n.md](i18n.md) | languages |
| [testing.md](testing.md) | the mock and the Eleventy stand-in |
| [security.md](security.md) | protections and your part |
| [performance.md](performance.md) | requests, rate limits, build time, memory |
| [troubleshooting.md](troubleshooting.md), [faq.md](faq.md) | help |
| [exponential-background.md](exponential-background.md) | the CMS this talks to |
| [glossary.md](glossary.md), [upgrading.md](upgrading.md), [maintainers.md](maintainers.md) | terms, policy, development |

Every TypeScript block in these pages is type-checked in CI; JavaScript and JSON blocks are parsed.
