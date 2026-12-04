// imageHtml() and the expImage filter: an <img> with srcset, every attribute escaped, unsafe addresses refused.
import assert from 'node:assert/strict';
import { exponentialPlugin, imageHtml, type ImageHtmlOptions } from '@exponentialcms/eleventy';
import { fakeEleventy } from '../_mock/eleventy.js';
import { show } from '../_mock/site.js';

const image = {
  alt: 'The harbour "at dawn"',
  variations: [
    { alias: 'i480', url: '/img/harbour-480.jpg', width: 480, height: 320 },
    { alias: 'i1200', url: '/img/harbour-1200.jpg', width: 1200, height: 800 },
  ],
};
const options: ImageHtmlOptions = { srcSetAliases: ['i480', 'i1200'], sizes: '100vw', class: 'hero' };
const html = imageHtml(image, 'i1200', options);
show(html);
assert.equal(
  html,
  '<img src="/img/harbour-1200.jpg" alt="The harbour &quot;at dawn&quot;" width="1200" height="800" srcset="/img/harbour-480.jpg 480w, /img/harbour-1200.jpg 1200w" sizes="100vw" loading="lazy" class="hero">',
);

// the filter is the same function
const eleventy = fakeEleventy();
eleventy.addPlugin(exponentialPlugin);
assert.equal(eleventy.filter('expImage', image, 'i1200', options), html);
assert.equal(eleventy.filter('expImage', image, 'i480'), imageHtml(image, 'i480'));

// eager loading for the first image of a page, and an alt fallback
assert.match(imageHtml({ alt: '', variations: image.variations }, 'i480', { loading: 'eager', alt: 'Harbour' }), /alt="Harbour".*loading="eager"/);

// nothing for a missing alias, an unsafe address, no image
assert.equal(imageHtml(image, 'i2400'), '');
assert.equal(imageHtml({ variations: [{ alias: 'x', url: 'javascript:alert(1)', width: 1, height: 1 }] }, 'x'), '');
assert.equal(imageHtml(null, 'i480'), '');

// sizes that are not positive whole numbers are left out
assert.equal(imageHtml({ variations: [{ alias: 'x', url: '/a.jpg', width: 0, height: null }] }, 'x'), '<img src="/a.jpg" alt="" loading="lazy">');
