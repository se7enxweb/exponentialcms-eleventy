/**
 * @exponentialcms/eleventy: Exponential content in Eleventy 3 sites. Filters for rich text and images, an async
 * shortcode, global data, and collections for _data files that fail the build rather than publish a partial site.
 */
export { exponentialGlobalData, exponentialPlugin, imageHtml } from './plugin.js';
export type { EleventyConfigLike, ExponentialPluginOptions, ImageHtmlOptions, RichTextInput } from './plugin.js';
export { exponentialCollection, paginationItems } from './collection.js';
export type { CollectionNode, ExponentialCollectionOptions, PaginationItemsOptions } from './collection.js';
export { safeSlug } from './slug.js';
