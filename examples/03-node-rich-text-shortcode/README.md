# 03: The node rich text shortcode

**Shows:** the async shortcode `expNodeRichText(nodeId, className, field, language?)` that `exponentialPlugin()`
registers when it has a `client`.

```bash
npm run build && npm run examples -- 03
```

```njk
{% expNodeRichText 215, "ng_article", "body" %}
{% expNodeRichText 215, "ng_article", "body", "ger-DE" %}
```

- One request per node, class, field and language for the whole build; a failed request is not remembered, so a
  later call tries again.
- `nodeId` must be a positive integer; `className` and `field` must be identifiers (`[A-Za-z_][A-Za-z0-9_]*`), since
  they are written into the query. Values (id, language) travel as variables.
- A node that cannot be read (missing, or not readable for the client's user) fails the build with
  `expNodeRichText: node <id> cannot be read`.
- Only an own field of the answer is rendered, so a field named `constructor` renders nothing.
