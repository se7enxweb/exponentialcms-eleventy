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

/** The part of Eleventy's config object the plugin uses (structural: no import of @11ty/eleventy). */
export interface EleventyConfigLike {
  addFilter(name: string, callback: (...args: never[]) => unknown): unknown;
  addAsyncShortcode?(name: string, callback: (...args: never[]) => Promise<unknown>): unknown;
  addGlobalData?(name: string, data: unknown): unknown;
}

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

/** A rich text value as templates hold it: the XML, a RichText field ({ xml }), or a parsed document. */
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
 * The <img> of an image alias as HTML, every attribute escaped; '' when the alias was not asked for or its address is
 * not safe (javascript:, data:).
 *
 *   imageHtml(article.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' });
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
 * Global data from one query, for eleventyConfig.addGlobalData() or a _data/*.js file: Eleventy calls the function
 * once per build.
 *
 *   // _data/site.js
 *   export default exponentialGlobalData(client, '{ siteaccess { name rootNodeId } }');
 */
export function exponentialGlobalData<TData = unknown>(
  client: Pick<ExponentialClient, 'request'>,
  document: string,
  variables?: Record<string, unknown>,
): () => Promise<TData> {
  return () => client.request<TData>(document, variables);
}

/**
 * Registers the filters expRichText, expRichTextMarkdown and expImage; with a client also the async shortcode
 * expNodeRichText(nodeId, className, field, language?) and the global data of options.globalData.
 *
 *   {{ article.body | expRichText | safe }}
 *   {{ article.image | expImage("i1200", { srcSetAliases: ["i480", "i1200"], sizes: "100vw" }) | safe }}
 *   {% expNodeRichText 215, "ng_article", "body" %}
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
