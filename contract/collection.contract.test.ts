/** The collection against a real Exponential: EXPONENTIAL_CONTRACT_URL (a demo or test site, read only). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { exponentialCollection, paginationItems } from '../src/index.js';

const url = process.env['EXPONENTIAL_CONTRACT_URL'];

test('the collection reads the children of the root of the siteaccess, with safe slugs', { skip: url ? false : 'EXPONENTIAL_CONTRACT_URL is not set' }, async () => {
  const client = createClient({ url: url ?? '' });
  const root = await client.request<{ siteaccess: { rootNodeId: number } }>('{ siteaccess { rootNodeId } }');
  const nodes = await exponentialCollection<{ name: string }>({ client, parentId: root.siteaccess.rootNodeId, selection: 'name', pageSize: 5 })();
  assert.ok(nodes.length > 0, 'the root has children');
  assert.ok(nodes.every((n) => typeof n.name === 'string' && 'urlAlias' in n));
  const items = paginationItems(nodes);
  assert.equal(items.length, nodes.length);
  assert.ok(items.every((i) => /^[a-z0-9._-]+(\/[a-z0-9._-]+)*$/.test(i.slug)));
});
