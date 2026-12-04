# 04: Global data

**Shows:** `exponentialGlobalData()` and the `globalData` option of `exponentialPlugin()`.

```bash
npm run build && npm run examples -- 04
```

Two ways to the same result: a variable available in every template.

```js
// _data/site.js
import { exponentialGlobalData } from '@exponentialcms/eleventy';
import { client } from '../exponential.js';
export default exponentialGlobalData(client, '{ siteaccess { name rootNodeId } }');
```

```js
// eleventy.config.js
eleventyConfig.addPlugin(exponentialPlugin, { client, globalData: { site: { document: '{ siteaccess { name rootNodeId } }' } } });
```

Eleventy calls the function once per build. A failing query (network, a GraphQL error) throws and fails the build.
