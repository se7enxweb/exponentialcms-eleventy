// A whole static build in miniature: collection -> pagination -> templates using the filters -> files on disk.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createClient } from '@exponentialcms/client';
import { exponentialCollection, exponentialPlugin, paginationItems } from '@exponentialcms/eleventy';
import { articles, fakeEleventy, walkPage } from '../_mock/eleventy.js';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({
  operations: { ExponentialWalkChildren: (request) => ({ data: walkPage(request.variables) }) },
  fallback: () => ({ data: { siteaccess: { name: 'site', rootNodeId: 2 } } }),
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });

// eleventy.config.js
const eleventy = fakeEleventy();
eleventy.addPlugin(exponentialPlugin, { client, globalData: { site: { document: '{ siteaccess { name rootNodeId } }' } } });

// _data/articles.js
const data = paginationItems(await exponentialCollection<{ name: string; body: { xml: string } }>({ client, parentId: 89, selection: 'name body { xml }' })(), { stripPrefix: 'showcase/' });

// the paginated template, rendered once per item (a stand-in for Nunjucks: the filters are the real ones)
const out = join('build-examples', 'out', '07');
const siteData = (await eleventy.data('site')) as { siteaccess: { name: string } };
for (const article of data) {
  const html = `<title>${article.name} | ${siteData.siteaccess.name}</title>\n${String(eleventy.filter('expRichText', article.body))}\n`;
  const file = join(out, article.slug, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
show(data.map((a) => `/${a.slug}/`));
assert.equal(data.length, articles.length);
assert.equal(readFileSync(join(out, 'article-1', 'index.html'), 'utf8'), '<title>Article 1 | site</title>\n<p>Text of article 1.</p>\n');
