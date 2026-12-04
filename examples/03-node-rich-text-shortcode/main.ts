// The async shortcode expNodeRichText: one rich text field of one node, asked once per node, field and language.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { exponentialPlugin } from '@exponentialcms/eleventy';
import { fakeEleventy } from '../_mock/eleventy.js';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({
  operations: {
    ExponentialEleventyRichText: (request) => {
      const id = request.variables?.['id'];
      if (id === 999) return { data: { node: null } };
      const german = request.variables?.['language'] === 'ger-DE';
      return { data: { node: { body: { xml: `<section><paragraph>${german ? 'Über uns' : 'About us'} (node ${String(id)})</paragraph></section>` } } } };
    },
  },
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });
const eleventy = fakeEleventy();
eleventy.addPlugin(exponentialPlugin, { client });

const html = await eleventy.shortcode('expNodeRichText', 215, 'ng_article', 'body');
show(html);
assert.equal(html, '<p>About us (node 215)</p>');
assert.equal(await eleventy.shortcode('expNodeRichText', 215, 'ng_article', 'body', 'ger-DE'), '<p>Über uns (node 215)</p>');

// the same node, field and language again: no new request (one per build)
await eleventy.shortcode('expNodeRichText', 215, 'ng_article', 'body');
assert.equal(site.requests.length, 2);
// the query names the class and the field; values travel as variables
assert.match(site.requests[0]?.query ?? '', /\.\.\. on ng_article \{ body \{ xml \} \}/);
assert.deepEqual(site.requests[1]?.variables, { id: 215, language: 'ger-DE' });

// refusals: a node that cannot be read, a bad id, names that are not identifiers
await assert.rejects(eleventy.shortcode('expNodeRichText', 999, 'ng_article', 'body'), /node 999 cannot be read/);
await assert.rejects(eleventy.shortcode('expNodeRichText', 0, 'ng_article', 'body'), TypeError);
await assert.rejects(eleventy.shortcode('expNodeRichText', 215, 'ng_article } evil {', 'body'), TypeError);
// a failed request is not remembered: the next call asks again
await assert.rejects(eleventy.shortcode('expNodeRichText', 999, 'ng_article', 'body'));
assert.equal(site.requests.filter((r) => r.variables?.['id'] === 999).length, 2);
