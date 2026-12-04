# Maintainer guide

**What this is.** How `@exponentialcms/eleventy` is built, tested, documented and released. **When to use it.** Before
a pull request and before a release.

Quick example, the local check CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts       the public API
  plugin.ts      exponentialPlugin (filters, shortcode, global data), imageHtml, exponentialGlobalData
  collection.ts  exponentialCollection (on collectChildren of @exponentialcms/query), paginationItems
  slug.ts        safeSlug
test/            unit tests with a fake config and a fake client
contract/        tests against a real demo site
examples/        runnable examples; _mock/ holds the mock site and the Eleventy stand-in
scripts/         build, CommonJS check, docs and examples tooling
```

Rules: no runtime dependencies (peers only); no import of `@11ty/eleventy`; everything that would make the site
incomplete throws; values go into queries only as variables; every output attribute is escaped.

## Scripts

| Script | Does |
|---|---|
| `npm run build` | ESM and CommonJS builds into `dist/` |
| `npm run typecheck`, `npm run lint`, `npm test` | as named |
| `npm run check:cjs` | loads the CommonJS build |
| `npm run docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `npm run docs:check` | fails on a stale API reference, an export without an example or an unclosed example fence, then type-checks every TypeScript block and parses every JavaScript and JSON block of the README, `docs/` and the example READMEs (`njk`, `liquid` and shell blocks are counted) |
| `npm run examples` | compiles and runs every example against the mock |

Builds on the shared host: niced, one at a time.

## CI

`ci.yml` runs on every push and pull request on Node 20, 22 and 24: lint, typecheck, test, build, check:cjs,
docs:check, examples, pack. `live.yml` runs daily against a live Exponential 6 site.

## Adding things

**A filter.** Add it in `exponentialPlugin` with an `exp` name; make it a pure function of its arguments; escape
every attribute; document it in [plugin.md](plugin.md), [configuration.md](configuration.md) and
[templates.md](templates.md); add it to an example.

**A collection option.** Pass it through to `WalkOptions` only when `@exponentialcms/query` supports it; keep the
"throw rather than publish a partial site" rule.

**A datatype or field.** The package is schema-agnostic: fields are in your selection. A new datatype needs a
renderer only if templates need one (images and rich text have theirs). Its value format belongs in
`@exponentialcms/datatypes`, its types in `@exponentialcms/codegen`.

**Regenerating from the schema.** Nothing here is generated from the schema. Types of your content come from
`@exponentialcms/codegen`; use them as the type parameter of `exponentialCollection<T>()`.

## Known limits (candidates for future work)

- `exponentialCollection` passes no abort signal to the walk.
- The shortcode cache lives as long as the plugin registration.
- `safeSlug` keeps ASCII only.

## Release checklist

A published version is permanent: never moved, replaced or re-published; mistakes are fixed by the next version.

1. Choose the version by [upgrading.md](upgrading.md); check existing tags (`git tag -l 'v*' --sort=version:refname`)
   and npm versions.
2. Raise `version` in `package.json` and date the `CHANGELOG.md` heading, in one commit.
3. Clean checkout, the full check above, CI green.
4. `npm pack` and inspect: `dist/`, `src/`, `docs/`, README, LICENSE, CHANGELOG.
5. A maintainer tags `v<version>`, publishes, and creates the GitHub release.
