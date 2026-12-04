# Caching

**What this is.** What is cached during an Eleventy build, what is not, and how a static site's "cache" is really
the build itself. **When to use it.** Planning rebuilds, or wondering why a change does not show.

Quick example: the only cache of this package is the shortcode's, one request per node, class, field and language
per build:

```njk
{% expNodeRichText 215, "ng_article", "body" %}  {# asks the site #}
{% expNodeRichText 215, "ng_article", "body" %}  {# answered from the build's cache #}
```

## What is cached

| Thing | Cached? | For how long |
|---|---|---|
| `expNodeRichText` results | yes, by node, class, field, language | the plugin registration (one build); failures are not kept |
| collections (`exponentialCollection`) | no: Eleventy calls the data function once per build | one build, by Eleventy's data cascade |
| global data | no: Eleventy calls the function once per build | one build |
| filters | no: pure functions of their input | none needed |
| the generated site | yes: it is static | until the next build |

## The site is the cache

A static site shows the content of its last build. Freshness is decided by **when you build**:

| Approach | Freshness | Set-up |
|---|---|---|
| rebuild on every publish (webhook) | minutes after a publish | [rebuilds.md](rebuilds.md) |
| scheduled builds | the schedule | a cron job of your CI |
| manual | whenever someone builds | none |

## Cache tags in a static site

Exponential's answers carry cache tags (`X-Exponential-Cache-Tags`). A static build does not need them: it rebuilds
everything. They matter if a CDN in front of your static host caches pages with tags; then tag each page with the
tags of the queries it used and purge by event. That takes a server-rendered setup (see `@exponentialcms/node` or a
framework package); this package's data functions return data only, not the tags.

## Eleventy's own fetch cache

`@11ty/eleventy-fetch` caches HTTP responses on disk between builds. It is not used here: every build asks the CMS,
which is what makes a rebuild show new content. Do not wrap the client in a disk cache unless you also purge it on
webhooks.

## The server's caches

Exponential caches persisted queries server-side, but a build sends ad-hoc queries (the walk, the shortcode), which
the server never caches. For a build of thousands of pages, that is still cheap: the server batches loading (one
page of 100 nodes costs a handful of SQL statements). See [performance.md](performance.md).
