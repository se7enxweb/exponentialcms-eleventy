// The plugin's three filters: rich text to HTML and Markdown, images to <img>. No client needed.
import assert from 'node:assert/strict';
import { parseRichText } from '@exponentialcms/richtext';
import { exponentialPlugin, type RichTextInput } from '@exponentialcms/eleventy';
import { fakeEleventy } from '../_mock/eleventy.js';
import { show } from '../_mock/site.js';

const eleventy = fakeEleventy();
eleventy.addPlugin(exponentialPlugin, {
  resolveLink: (link: { nodeId?: number | null }) => (link.nodeId ? `/node/${link.nodeId}/` : null),
  headingOffset: 1,
});
assert.deepEqual([...eleventy.filters.keys()], ['expRichText', 'expRichTextMarkdown', 'expImage']);
assert.equal(eleventy.shortcodes.size, 0, 'no shortcode without a client');

const xml = '<section><header>Intro</header><paragraph>See <link node_id="5">the guide</link> &lt;b&gt;now&lt;/b&gt;.</paragraph><paragraph><link url="javascript:alert(1)">bad</link></paragraph></section>';
const html = String(eleventy.filter('expRichText', xml));
show(html);
assert.match(html, /<h2>Intro<\/h2>/, 'headingOffset 1: the first heading is an h2');
assert.match(html, /<a href="\/node\/5\/">the guide<\/a>/);
assert.match(html, /&lt;b&gt;now&lt;\/b&gt;/, 'text is escaped');
assert.doesNotMatch(html, /javascript:/, 'unsafe links lose their address');

// every input form of a rich text value gives the same HTML
const inputs: RichTextInput[] = [xml, { xml }, parseRichText(xml)];
for (const input of inputs) assert.equal(eleventy.filter('expRichText', input), html);
assert.equal(eleventy.filter('expRichText', null), '');
assert.equal(eleventy.filter('expRichText', { xml: null }), '');

const markdown = String(eleventy.filter('expRichTextMarkdown', { xml }));
show(markdown);
assert.match(markdown, /\[the guide\]\(\/node\/5\/\)/);
