// paginationItems() and safeSlug(): safe permalinks from URL aliases, with prefixes, fallbacks and collisions.
import assert from 'node:assert/strict';
import { paginationItems, safeSlug, type PaginationItemsOptions } from '@exponentialcms/eleventy';
import { show } from '../_mock/site.js';

assert.equal(safeSlug('Showcase/Article Test'), 'showcase/article-test');
assert.equal(safeSlug('../../etc/passwd'), 'etc/passwd');
assert.equal(safeSlug('Café/Crème brûlée'), 'cafe/creme-brulee');
assert.equal(safeSlug('a\\b/%2e%2e/c'), 'a/b/c');
assert.equal(safeSlug('news/hello%20world'), 'news/hello-world');
assert.equal(safeSlug(''), null);
assert.equal(safeSlug('/'), null);
assert.equal(safeSlug(null), null);
assert.equal(safeSlug('x'.repeat(150))?.length, 100, 'a segment is cut at 100 characters');

const nodes = [
  { id: 1, location: { id: 70 }, urlAlias: 'showcase/Article Test', name: 'Article Test' },
  { id: 2, location: { id: 71 }, urlAlias: 'showcase', name: 'Showcase' },
  { id: 3, location: { id: 72 }, urlAlias: '', name: 'Home' },
];
const options: PaginationItemsOptions = { stripPrefix: 'showcase/' };
const items = paginationItems(nodes, options);
show(items.map((i) => i.slug));
assert.deepEqual(items.map((i) => i.slug), ['article-test', '71', '72'], 'the prefix node itself and the root fall back to their location id');
assert.deepEqual(paginationItems(nodes, { ...options, missing: 'skip' }).map((i) => i.id), [1]);

// two nodes on one slug, or a content field named slug: the build fails instead of overwriting a page
assert.throws(() => paginationItems([{ id: 1, location: null, urlAlias: 'A b' }, { id: 2, location: null, urlAlias: 'a-b' }]), /1 and 2 would both be published at a-b/);
assert.throws(() => paginationItems([{ id: 1, location: null, urlAlias: 'a', slug: 'x' }]), /field named slug/);
