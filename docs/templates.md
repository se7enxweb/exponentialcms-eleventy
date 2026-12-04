# Template languages: Nunjucks, Liquid, WebC (deep dive)

**What this is.** How the filters and the shortcode are written in each of Eleventy's template languages, and where
escaping differs. **When to use it.** Your site uses something other than Nunjucks, or output appears escaped twice
or not at all.

Quick example, the same image in Nunjucks and Liquid:

```njk
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
```

```liquid
{{ article.image | expImage: "i1200", imageOptions }}
```

## Escaping

The filters return **HTML**. Whether a template language escapes filter output decides what you write:

| Language | Escapes filter output? | Write |
|---|---|---|
| Nunjucks (`.njk`) | yes, with Eleventy's default `autoescape` | `{{ value \| expRichText \| safe }}` |
| Liquid (`.liquid`) | no | `{{ value \| expRichText }}` |
| WebC (`.webc`) | `@html` renders its value as HTML | pass the filter's result to `@html`; how a WebC component calls Eleventy filters is described in Eleventy's WebC documentation |
| JavaScript (`.11ty.js`) | no | `` `${this.expRichText(article.body)}` `` |

The output is safe to insert: every text and attribute was escaped by the renderer. Adding `| safe` in Nunjucks
prevents a second escape (which would show `&lt;p&gt;` on the page); it does not make unsafe content pass.

## Arguments with options

Nunjucks has object literals:

```njk
{{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
```

Liquid has none in filter arguments: define the options in front matter or data, and pass the variable:

```liquid
---
imageOptions:
  srcSetAliases: ["i480", "i1200"]
  sizes: "100vw"
---
{{ article.image | expImage: "i1200", imageOptions }}
```

## The shortcode

```njk
{% expNodeRichText 215, "ng_article", "body" %}
```

```liquid
{% expNodeRichText 215, "ng_article", "body" %}
```

In Nunjucks and Liquid, shortcode output is not escaped. In a JavaScript template it is an async function of
`this`: `await this.expNodeRichText(215, 'ng_article', 'body')`.

## Markdown pages

Eleventy processes `.md` files with a template language first (Liquid by default). Rich text rendered to HTML inside
Markdown is fine; leave a blank line around it so Markdown does not wrap it in a paragraph. `expRichTextMarkdown` is
for when you want Markdown text itself (a feed, a `.md` output file).
