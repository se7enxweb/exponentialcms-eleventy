# Troubleshooting

**What this is.** Symptoms, causes and fixes for what commonly goes wrong in an Eleventy build with Exponential.
**When to use it.** A build fails or a page looks wrong.

Quick example, the first check: can the build machine read the parent node at all?

```bash
curl -s "$EXPONENTIAL_URL/api/graphql" -H 'Content-Type: application/json' \
     -d '{"query":"{ node(id: 89) { name } siteaccess { name } currentUser { signedInBy } }"}'
```

## Build failures

| Message | Cause | Fix |
|---|---|---|
| `exponential: node 89 cannot be read` | wrong id, the node is hidden, or the build's user may not read it | check the id; use a key with the right policies |
| `more than N pages below node 89` | more content than `maxPages * pageSize` | raise `maxPages` |
| `... repeated the cursor ...`, `... gave no cursor` | a proxy or cache in front of `/api/graphql` returns the same answer twice | exempt `/api/graphql` from that cache |
| `content X came twice at the same place` | content moved during the build | build again |
| `content A and B would both be published at x` | two aliases slug the same | rename one, or use `stripPrefix` differently |
| `has a field named slug` | your selection asks for `slug` | `contentSlug: slug` |
| `COMPLEXITY_LIMIT` | `pageSize` times your selection is too much | lower `pageSize` |
| `VALIDATION ... Cannot query field` | the field is not in the schema (class changed, naming style, `_field` suffix) | check the schema; `name` becomes `name_field` for an attribute named `name` |
| `expNodeRichText: node N cannot be read` | as for the collection | as above |
| `TypeError: expNodeRichText: the class and the field are identifiers` | quotes, spaces or a dash in the names | use the identifiers as the schema has them |
| `ExponentialShieldChallengeError` | the request shield blocks the build machine | exempt `/api/**` on the site |

## Wrong output

| Symptom | Cause | Fix |
|---|---|---|
| `&lt;p&gt;` visible on the page | Nunjucks escaped the filter's HTML | add `| safe` |
| raw `<p>` tags escaped twice in Liquid | `| escape` after the filter | drop it; the output is already safe |
| an image is missing | the alias was not in `variations(aliases: [...])`, or its URL is not `http(s)` | ask for the alias |
| a link renders as plain text | `resolveLink` returned `null`, or the address had an unsafe scheme | map the node, or fix the link |
| a heading level is off | `headingOffset` | set it to 1 when the page has its own `h1` |
| embedded images are missing from rich text | `renderEmbed` not set | provide it |
| the wrong language | no translation; the siteaccess's choice was used | select `language` and check it |
| a content change does not show in `--serve` | the shortcode cache of the running server | restart the dev server |

## Getting help

Collect the package versions (`npm ls @exponentialcms/eleventy @exponentialcms/client @exponentialcms/query
@exponentialcms/richtext`), the Eleventy version, the full error, and the request id of the failing request (the
client's errors carry `requestId`).
