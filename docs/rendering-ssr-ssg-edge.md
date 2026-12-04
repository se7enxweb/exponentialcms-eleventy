# SSG, SSR and the edge

**What this is.** Where this package runs: in an Eleventy build (static generation), and what that means for
server-side rendering, Eleventy Serverless, edge functions and the browser. **When to use it.** Deciding how a site
built with Eleventy gets Exponential content.

Quick example, the build command is the whole runtime:

```bash
EXPONENTIAL_URL=https://www.example.com npx @11ty/eleventy
```

## Static generation (what this package is for)

Everything runs in Node during the build: data files walk the content, templates call the filters, Eleventy writes
HTML. The output has no JavaScript of this package and no request to the CMS: visitors are served files.

| Phase | What runs |
|---|---|
| config | `exponentialPlugin` registers filters, shortcode, global data |
| data cascade | your `_data` functions: `exponentialCollection`, `exponentialGlobalData` |
| render | `expRichText`, `expRichTextMarkdown`, `expImage`, `expNodeRichText` |
| output | plain files; no runtime dependency |

## Server-side rendering

Eleventy 3 has no built-in per-request rendering (Eleventy Serverless was removed in 3.0). For pages that must be
rendered per request (previews, personal pages), use a server framework with `@exponentialcms/client` and its helpers,
next to the static site. The filters of this package are plain functions; you can call `imageHtml()` or the rich text
renderer from such a server too.

## The edge

The build does not run at the edge. An edge function can sit in front of the static output, for example to verify
the rebuild webhook ([rebuilds.md](rebuilds.md)) or to add headers. `@exponentialcms/edge` has edge-specific helpers.

## The browser

Nothing of this package runs in the browser. Interactive parts of a static page (a live search, a comment count) call
the API from the browser with `@exponentialcms/client` (anonymous, with CORS allowed on the site).

## Dev server

`npx @11ty/eleventy --serve` builds and watches. Collections and global data are asked again when Eleventy rebuilds
its data; the shortcode cache lives as long as the plugin registration. Restart the server if a content change does
not appear.
