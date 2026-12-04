# 01: The plugin's filters

**Shows:** `exponentialPlugin()` without a client, `EleventyConfigLike`, `RichTextInput`, and the filters
`expRichText` and `expRichTextMarkdown` (with `resolveLink` and `headingOffset`).

```bash
npm run build && npm run examples -- 01
```

In a template (Nunjucks escapes filter output, so add `| safe`):

```njk
{{ article.body | expRichText | safe }}
```

The filter accepts the XML string, the `RichText` field as the query returned it (`{ xml }`) or a parsed document.
Links to nodes go through `resolveLink`; links with an unsafe scheme keep their text but lose their address.
