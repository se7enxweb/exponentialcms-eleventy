// exponentialCollection(): every content below a node, page by page with cursors; an incomplete walk fails the build.
import assert from 'node:assert/strict';
import { createClient, ExponentialAbortError } from '@exponentialcms/client';
import { exponentialCollection, type CollectionNode, type ExponentialCollectionOptions } from '@exponentialcms/eleventy';
import { articles, walkPage } from '../_mock/eleventy.js';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({ operations: { ExponentialWalkChildren: (request) => ({ data: walkPage(request.variables) }) } });
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });

const options: ExponentialCollectionOptions = { client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name body { xml }', pageSize: 3 };
const collect = exponentialCollection<{ name: string; body: { xml: string } }>(options);
const nodes: CollectionNode<{ name: string; body: { xml: string } }>[] = await collect();
show(nodes.map((n) => `${n.id} ${n.urlAlias}`));
assert.equal(nodes.length, articles.length);
assert.equal(site.requests.length, 3, '7 nodes in pages of 3: three requests');
assert.match(site.requests[0]?.query ?? '', /name body \{ xml \} urlAlias/, 'urlAlias is always read');
assert.deepEqual(site.requests[0]?.variables, { parentId: 89, depth: 3, first: 3, sortField: 'PATH', sortOrder: 'ASC', classes: ['ng_article'] });

// maxPages: a walk longer than that throws, so no partial site is published
await assert.rejects(exponentialCollection({ ...options, maxPages: 2 })(), /more than 2 pages/);

// a server that repeats a cursor, or loses the parent: the build fails
const broken = mockSite({ operations: { ExponentialWalkChildren: () => ({ data: { children: { pageInfo: { hasNextPage: true, endCursor: 'same' }, nodes: [] } } }) } });
await assert.rejects(exponentialCollection({ client: createClient({ url: 'https://cms.example.com', fetch: broken.fetch }), parentId: 89, selection: 'name' })(), /repeated the cursor/);
const gone = mockSite({ operations: { ExponentialWalkChildren: () => ({ data: { children: null } }) } });
await assert.rejects(exponentialCollection({ client: createClient({ url: 'https://cms.example.com', fetch: gone.fetch }), parentId: 89, selection: 'name' })(), /node 89 cannot be read/);

// a selection that tries to break out of the node is refused before any request
await assert.rejects(exponentialCollection({ client, parentId: 89, selection: 'name } } evil {' })());

// signal: an abort stops the request in flight (the client throws ExponentialAbortError, whose cause is the reason),
// no further page is asked for, and nothing partial is returned
const stop = new AbortController();
const slow = mockSite({
  operations: {
    ExponentialWalkChildren: (request) => {
      stop.abort(new Error('the build was stopped'));
      return { data: walkPage(request.variables) };
    },
  },
});
const stoppable = exponentialCollection({ client: createClient({ url: 'https://cms.example.com', fetch: slow.fetch }), parentId: 89, selection: 'name', pageSize: 3, signal: stop.signal });
await assert.rejects(stoppable(), (error: unknown) => error instanceof ExponentialAbortError && String((error as Error).cause).includes('the build was stopped'));
assert.equal(slow.requests.length, 1, 'no request after the abort');
