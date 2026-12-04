# 02: Images

**Shows:** `imageHtml()`, `ImageHtmlOptions`, and the `expImage` filter.

```bash
npm run build && npm run examples -- 02
```

Ask for the aliases in the query: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.

```njk
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
```

| Case | Output |
|---|---|
| the alias was asked for, its URL is `http(s):` or a site path | an `<img>` with every attribute escaped |
| the alias is missing, or its URL is `javascript:`, `data:` or another scheme | `''` |
| `width`/`height` not positive whole numbers | the attribute is left out |
| the image has no `alt` (or an empty one) | `options.alt`, else `alt=""` |
