/**
 * The Eleventy plugin: filters for rich text and images, an async shortcode for the rich text of one node, and global
 * data from a query.
 *
 *   // eleventy.config.js
 *   import { createClient } from '@exponentialcms/client';
 *   import { exponentialPlugin } from '@exponentialcms/eleventy';
 *   const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
 *   export default function (eleventyConfig) {
 *     eleventyConfig.addPlugin(exponentialPlugin, { client, resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}/` : null) });
 *   }
 */

import { imageAttributes, type ExponentialClient, type ImageValueLike } from '@exponentialcms/client';
import { escapeHtml, parseRichText, toHtml, toMarkdown, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';

/**
 * The part of Eleventy's config object the plugin uses: `addFilter`, and (optional) `addAsyncShortcode` and
 * `addGlobalData`. Structural, so the package never imports `@11ty/eleventy`; Eleventy 3's config object fits, and so
 * does a fake in tests.
 *
 * @example
 * ```ts
 * import { exponentialPlugin, type EleventyConfigLike } from '@exponentialcms/eleventy';
 *
 * // a fake config for a unit test: it records what the plugin registers
 * const filters = new Map<string, (...args: never[]) => unknown>();
 * const fake: EleventyConfigLike = { addFilter: (name, callback) => void filters.set(name, callback) };
 * exponentialPlugin(fake);
 * console.log([...filters.keys()]); // ['expRichText', 'expRichTextMarkdown', 'expImage']
 * ```
 */
export interface EleventyConfigLike {
  addFilter(name: string, callback: (...args: never[]) => unknown): unknown;
  addAsyncShortcode?(name: string, callback: (...args: never[]) => Promise<unknown>): unknown;
  addGlobalData?(name: string, data: unknown): unknown;
}

/**
 * The options of {@link exponentialPlugin}. Without `client` only the three filters are registered; with it also
 * the shortcode `expNodeRichText` and the global data of `globalData`. `resolveLink`, `renderEmbed`, `renderCustom`
 * and `headingOffset` go to the rich text renderer of `@exponentialcms/richtext`.
 *
 * @example
 * ```ts
 * import { exponentialPlugin, type ExponentialPluginOptions } from '@exponentialcms/eleventy';
 *
 * const options: ExponentialPluginOptions = {
 *   client,
 *   resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}/` : null),
 *   headingOffset: 1,
 *   globalData: { site: { document: '{ siteaccess { name rootNodeId } }' } },
 * };
 * eleventyConfig.addPlugin(exponentialPlugin, options);
 * ```
 */
export interface ExponentialPluginOptions {
  /** Needed for the shortcode and the global data; the filters work without it. */
  client?: Pick<ExponentialClient, 'request'>;
  /** The address of a link into the site (node, object, url_id): see RenderOptions of @exponentialcms/richtext. */
  resolveLink?: RenderOptions['resolveLink'];
  renderEmbed?: RenderOptions['renderEmbed'];
  renderCustom?: RenderOptions['renderCustom'];
  headingOffset?: number;
  /** Global data from queries: { site: { document, variables } } makes `site` available in every template. */
  globalData?: Record<string, { document: string; variables?: Record<string, unknown> }>;
}

/**
 * A rich text value as templates hold it: the stored XML as a string, a `RichText` field of an answer (`{ xml }`), a
 * document parsed by `parseRichText()`, or nothing (`null`/`undefined`, rendered as an empty string).
 *
 * @example
 * ```ts
 * import { parseRichText } from '@exponentialcms/richtext';
 * import type { RichTextInput } from '@exponentialcms/eleventy';
 *
 * const inputs: RichTextInput[] = [
 *   '<section><paragraph>Hello</paragraph></section>',
 *   { xml: '<section><paragraph>Hello</paragraph></section>' },
 *   parseRichText('<section><paragraph>Hello</paragraph></section>'),
 *   null,
 * ];
 * ```
 */
export type RichTextInput = string | { xml?: string | null } | RichTextDocument | null | undefined;

function documentOf(value: RichTextInput): RichTextDocument {
  if (value && typeof value === 'object' && 'type' in value && value.type === 'document') return value;
  if (value && typeof value === 'object' && 'xml' in value) return parseRichText(value.xml ?? '');
  return parseRichText(typeof value === 'string' ? value : '');
}

function renderOptions(options: ExponentialPluginOptions): RenderOptions {
  const out: RenderOptions = {};
  if (options.resolveLink) out.resolveLink = options.resolveLink;
  if (options.renderEmbed) out.renderEmbed = options.renderEmbed;
  if (options.renderCustom) out.renderCustom = options.renderCustom;
  if (options.headingOffset !== undefined) out.headingOffset = options.headingOffset;
  return out;
}

/**
 * The options of {@link imageHtml} and of the `expImage` filter's third argument.
 *
 * @example
 * ```ts
 * import { imageHtml, type ImageHtmlOptions } from '@exponentialcms/eleventy';
 *
 * const options: ImageHtmlOptions = { srcSetAliases: ['i480', 'i1200'], sizes: '100vw', alt: 'Photo', loading: 'eager', class: 'hero' };
 * imageHtml({ alt: 'Harbour', variations: [{ alias: 'i1200', url: '/h.jpg', width: 1200, height: 800 }] }, 'i1200', options);
 * ```
 */
export interface ImageHtmlOptions {
  srcSetAliases?: string[];
  sizes?: string;
  /** The alternative text when the image has none. */
  alt?: string;
  /** Default: lazy. */
  loading?: 'lazy' | 'eager';
  class?: string;
}

/**
 * The `<img>` of an image alias as HTML, every attribute escaped; `''` when the alias was not asked for or its
 * address is not safe (`javascript:`, `data:`, another scheme). Built on `imageAttributes()` of the client: `srcset`
 * from `srcSetAliases`, `sizes` only with a srcset, `width`/`height` only as positive whole numbers, `loading="lazy"`
 * unless `eager`, and `alt` from the image, else `options.alt`, else empty.
 *
 * @param image - The Image value (`{ alt, variations }`), or null.
 * @param alias - The alias for `src`.
 * @param options - See {@link ImageHtmlOptions}.
 *
 * @example
 * ```ts
 * import { imageHtml } from '@exponentialcms/eleventy';
 *
 * const html = imageHtml(
 *   { alt: 'The harbour', variations: [{ alias: 'i480', url: '/h-480.jpg', width: 480, height: 320 }, { alias: 'i1200', url: '/h-1200.jpg', width: 1200, height: 800 }] },
 *   'i1200',
 *   { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' },
 * );
 * // <img src="/h-1200.jpg" alt="The harbour" width="1200" height="800" srcset="/h-480.jpg 480w, /h-1200.jpg 1200w" sizes="100vw" loading="lazy">
 * ```
 */
export function imageHtml(image: ImageValueLike | null | undefined, alias: string, options: ImageHtmlOptions = {}): string {
  const attributes: { srcSetAliases?: string[]; sizes?: string; alt?: string } = {};
  if (options.srcSetAliases) attributes.srcSetAliases = options.srcSetAliases;
  if (options.sizes) attributes.sizes = options.sizes;
  if (options.alt !== undefined) attributes.alt = options.alt;
  const img = imageAttributes(image, alias, attributes);
  if (!img) return '';
  const parts: string[] = [`src="${escapeHtml(img.src)}"`, `alt="${escapeHtml(img.alt)}"`];
  // only a positive whole number is a size; anything else from the server is left out (and escaped all the same)
  const size = (value: unknown): string | null => (typeof value === 'number' && Number.isInteger(value) && value > 0 ? escapeHtml(String(value)) : null);
  const width = size(img.width);
  const height = size(img.height);
  if (width !== null) parts.push(`width="${width}"`);
  if (height !== null) parts.push(`height="${height}"`);
  if (img.srcset !== undefined) parts.push(`srcset="${escapeHtml(img.srcset)}"`);
  if (img.sizes !== undefined) parts.push(`sizes="${escapeHtml(img.sizes)}"`);
  parts.push(`loading="${options.loading === 'eager' ? 'eager' : 'lazy'}"`);
  if (options.class) parts.push(`class="${escapeHtml(options.class)}"`);
  return `<img ${parts.join(' ')}>`;
}

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Global data from one query, for `eleventyConfig.addGlobalData()` or a `_data/*.js` file: a function Eleventy calls
 * once per build, which runs the query and returns its data. A failing query fails the build.
 *
 * @param client - Anything with the client's `request()`.
 * @param document - The query.
 * @param variables - Its variables.
 *
 * @example
 * ```ts
 * import { exponentialGlobalData } from '@exponentialcms/eleventy';
 *
 * // _data/site.js
 * export default exponentialGlobalData<{ siteaccess: { name: string; rootNodeId: number } }>(client, '{ siteaccess { name rootNodeId } }');
 * ```
 */
export function exponentialGlobalData<TData = unknown>(
  client: Pick<ExponentialClient, 'request'>,
  document: string,
  variables?: Record<string, unknown>,
): () => Promise<TData> {
  return () => client.request<TData>(document, variables);
}

/**
 * The Eleventy plugin. Registers the filters `expRichText` (HTML), `expRichTextMarkdown` (Markdown) and `expImage`
 * (an `<img>`); with a `client` also the async shortcode `expNodeRichText(nodeId, className, field, language?)`, which
 * reads one rich text field and is asked once per node, field and language in a build, and the global data of
 * `options.globalData`.
 *
 * @param eleventyConfig - Eleventy's config object.
 * @param options - See {@link ExponentialPluginOptions}.
 *
 * @example
 * ```ts
 * import { exponentialPlugin, type ExponentialPluginOptions } from '@exponentialcms/eleventy';
 *
 * // eleventy.config.js
 * export default function (config: typeof eleventyConfig): void {
 *   const options: ExponentialPluginOptions = { client, resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}/` : null) };
 *   config.addPlugin(exponentialPlugin, options);
 *   // or call it directly: exponentialPlugin(config, options)
 * }
 * ```
 */
export function exponentialPlugin(eleventyConfig: EleventyConfigLike, options: ExponentialPluginOptions = {}): void {
  const render = renderOptions(options);
  eleventyConfig.addFilter('expRichText', (value: RichTextInput) => toHtml(documentOf(value), render));
  eleventyConfig.addFilter('expRichTextMarkdown', (value: RichTextInput) => toMarkdown(documentOf(value), render));
  eleventyConfig.addFilter('expImage', (image: ImageValueLike | null | undefined, alias: string, imageOptions?: ImageHtmlOptions) =>
    imageHtml(image, alias, imageOptions ?? {}),
  );

  const client = options.client;
  if (!client) return;

  // one request per node, field and language for the whole build; the key holds every variable
  const cache = new Map<string, Promise<string>>();
  eleventyConfig.addAsyncShortcode?.('expNodeRichText', (nodeId: number, className: string, field: string, language?: string): Promise<string> => {
    if (!Number.isInteger(nodeId) || nodeId < 1) return Promise.reject(new TypeError('expNodeRichText: the node id is a positive integer'));
    if (!IDENTIFIER.test(String(className)) || !IDENTIFIER.test(String(field))) {
      return Promise.reject(new TypeError('expNodeRichText: the class and the field are identifiers'));
    }
    const variables: Record<string, unknown> = { id: nodeId };
    if (typeof language === 'string' && language !== '') variables['language'] = language;
    const key = JSON.stringify([className, field, variables]);
    let pending = cache.get(key);
    if (!pending) {
      const document = `query ExponentialEleventyRichText($id: Int, $language: String) { node(id: $id, language: $language) { ... on ${className} { ${field} { xml } } } }`;
      pending = client
        .request<{ node: Record<string, { xml?: string | null } | null | undefined> | null }>(document, variables)
        .then((data) => {
          if (!data.node) throw new Error(`expNodeRichText: node ${nodeId} cannot be read`);
          // an own field only: "constructor" or "__proto__" never reach the renderer
          const value = Object.hasOwn(data.node, field) ? data.node[field] : null;
          return toHtml(documentOf(value ?? null), render);
        });
      pending.catch(() => cache.delete(key));
      cache.set(key, pending);
    }
    return pending;
  });

  for (const [name, query] of Object.entries(options.globalData ?? {})) {
    eleventyConfig.addGlobalData?.(name, exponentialGlobalData(client, query.document, query.variables));
  }
}
