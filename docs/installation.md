# Installation

**What this is.** How to add `@exponentialcms/eleventy` and its peers to an Eleventy 3 site with each package manager,
and what each runtime needs. **When to use it.** Setting up a site.

Quick example:

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy` |
| pnpm | `pnpm add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy` |
| Yarn | `yarn add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy` |
| Bun | `bun add @exponentialcms/client @exponentialcms/query @exponentialcms/richtext @exponentialcms/eleventy` |
| Deno | `deno add npm:@exponentialcms/eleventy npm:@exponentialcms/client npm:@exponentialcms/query npm:@exponentialcms/richtext` |

The package has **no runtime dependencies** and never imports `@11ty/eleventy`. Its peers:

| Peer | Range | Optional | Used for |
|---|---|---|---|
| `@exponentialcms/client` | `^1.0.0` | no | `imageAttributes()` and the client type |
| `@exponentialcms/query` | `^1.0.0` | no | the cursor walk of collections |
| `@exponentialcms/richtext` | `^1.0.0` | no | rendering rich text |
| `@11ty/eleventy` | `^3.0.0` | yes | your site; the package only needs its config object |

Use a current `@exponentialcms/richtext`: earlier commits wrote link addresses with `)` into Markdown unencoded.

### Before the first npm release

Install every package from GitHub; each builds itself on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-richtext github:se7enxweb/exponentialcms-eleventy
```

Pin commits for reproducible builds (`github:se7enxweb/exponentialcms-eleventy#<commit>`).

## Runtimes

| Runtime | Version | Tested in CI | Notes |
|---|---|---|---|
| Node.js | 20, 22, 24 | yes, every push | Eleventy 3 needs Node 18+; the package needs 20+ |
| Eleventy | 3.x | no (a stand-in of its config object is) | the package uses `addFilter`, `addAsyncShortcode`, `addGlobalData` only |
| Bun, Deno | current | no | if Eleventy runs there, the package does: it uses only `fetch`-based peers |

## Module formats

| Import | Resolves to |
|---|---|
| `import { exponentialPlugin } from '@exponentialcms/eleventy'` (ESM `eleventy.config.js`) | `dist/esm/index.js` |
| `const { exponentialPlugin } = require('@exponentialcms/eleventy')` (CommonJS `.eleventy.js`) | `dist/cjs/index.js` |

Both are typed. CI checks the CommonJS build loads (`npm run check:cjs`).

## TypeScript

Eleventy configs and data files are usually JavaScript. In a TypeScript setup (`eleventy.config.ts` with a loader,
or type-checked JS with `// @ts-check`), the exports are fully typed; `EleventyConfigLike` types the config object
without depending on Eleventy's own types.
