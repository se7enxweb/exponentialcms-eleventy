// Global data from queries: exponentialGlobalData() for a _data file, and the plugin's globalData option.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { exponentialGlobalData, exponentialPlugin } from '@exponentialcms/eleventy';
import { fakeEleventy } from '../_mock/eleventy.js';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({
  fallback: (request) =>
    request.query?.includes('siteaccess')
      ? { data: { siteaccess: { name: 'site', rootNodeId: 2 } } }
      : { data: { children: { nodes: [{ name: 'News', url: '/news' }, { name: 'About', url: '/about' }] } } },
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });

// 1. a _data file: export default exponentialGlobalData(client, query)
const siteData = exponentialGlobalData<{ siteaccess: { name: string; rootNodeId: number } }>(client, '{ siteaccess { name rootNodeId } }');
assert.equal(typeof siteData, 'function');
assert.equal(site.requests.length, 0, 'nothing is asked until Eleventy calls it');
assert.deepEqual(await siteData(), { siteaccess: { name: 'site', rootNodeId: 2 } });

// 2. the plugin option: one entry per name
const eleventy = fakeEleventy();
eleventy.addPlugin(exponentialPlugin, {
  client,
  globalData: {
    site: { document: '{ siteaccess { name rootNodeId } }' },
    menu: { document: 'query ($parent: Int!) { children(parentId: $parent) { nodes { name url } } }', variables: { parent: 2 } },
  },
});
const menu = await eleventy.data('menu');
show(menu);
assert.deepEqual(menu, { children: { nodes: [{ name: 'News', url: '/news' }, { name: 'About', url: '/about' }] } });
assert.deepEqual(site.requests.at(-1)?.variables, { parent: 2 });
assert.deepEqual([...eleventy.globalData.keys()], ['site', 'menu']);
