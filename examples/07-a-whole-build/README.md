# 07: A whole build

**Shows:** the parts together, as an Eleventy build runs them: the plugin (filters and global data), a collection,
pagination items, and rendered files on disk (below `build-examples/out/07`).

```bash
npm run build && npm run examples -- 07
```

The stand-in renders with a template literal instead of Nunjucks; the filters, the walk and the slugs are the real
ones. A real site has the same three files: `eleventy.config.js`, `_data/articles.js` and a paginated template.
