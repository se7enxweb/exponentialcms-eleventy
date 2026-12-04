# Security

**What this is.** The security model of `@exponentialcms/eleventy`: what is escaped, what is refused, what cannot leave
the output folder, and what remains your job. **When to use it.** Before publishing a site, and in reviews of
templates and data files.

Quick example, the safe defaults in one template:

```njk
{{ article.body | expRichText | safe }}       {# escaped by the renderer; safe only stops a second escape #}
{{ article.image | expImage("i1200") | safe }} {# '' for javascript: and data: addresses #}
<a href="/{{ article.slug }}/">{{ article.name }}</a>  {# slug: a-z 0-9 . _ - segments only #}
```

## What the package does

| Risk | Protection |
|---|---|
| script injection through rich text | every text and attribute escaped by `@exponentialcms/richtext`; links keep an address only for `http(s):`, `mailto:`, `tel:` and paths |
| script injection through image URLs | `expImage` uses `imageAttributes()`: only `http(s):` and site paths; every attribute escaped |
| odd sizes in attributes | `width`/`height` only as positive whole numbers |
| query injection through the shortcode | values travel as variables; class and field names must be identifiers |
| prototype keys | the shortcode reads only an own field of the answer |
| query injection through selections | selections are checked for balanced braces (they are still code: never build them from input) |
| path traversal through aliases | `safeSlug` removes `.`, `..`, empty segments and every character but `a-z 0-9 . _ -` |
| two pages on one path | `paginationItems` throws on collisions |
| a site published with pages missing | an incomplete walk throws and fails the build |

## What remains your job

- **Credentials.** A key comes from the build environment, has `graphql:read` only, belongs to a user who may read
  only what the site publishes, and is limited to the siteaccess. See [authentication.md](authentication.md).
- **Your own HTML.** Fields you print without the filters (`{{ article.name }}`) are escaped by Nunjucks; in Liquid
  and JavaScript templates escape them yourself.
- **`renderEmbed` and `renderCustom`.** They return HTML you write: escape every value you put into it.
- **`resolveLink`.** Return paths of your site or `null`; never a value taken unchecked from content.
- **The rebuild route.** Verify the webhook signature before triggering a build ([rebuilds.md](rebuilds.md)).
- **Selections and queries** are code: keep them in your repository, never assembled from input.
