# 05: Collections

**Shows:** `exponentialCollection()`, `ExponentialCollectionOptions`, `CollectionNode`, and every way a walk fails the
build.

```bash
npm run build && npm run examples -- 05
```

```js
// _data/articles.js
import { exponentialCollection } from '@exponentialcms/eleventy';
import { client } from '../exponential.js';
export default exponentialCollection({ client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name body { xml }' });
```

| The walk | Result |
|---|---|
| reaches the last page | every node, with `id`, `remoteId`, `modified`, `location { id }`, `urlAlias` and the selection |
| more than `maxPages` pages (10 000) | throws `more than N pages below node P` |
| a page says there is more but gives no cursor, or repeats a cursor | throws |
| the same node twice at the same place (the tree changed) | throws |
| the parent cannot be read | throws `node P cannot be read` |
| a selection with unbalanced braces | throws before any request |
| any request error | the client's error, after its retries |
| `signal` aborts | the request in flight stops (the client's `ExponentialAbortError`, its `cause` the reason); between pages, the signal's reason; no further page is asked for |

A thrown error fails the Eleventy build, so a site is never published with pages missing.
