/**
 * Collections for _data/*.js files: every content below a node, read page by page with cursors. A walk that cannot
 * reach the end throws, so the build fails instead of publishing a site with pages missing.
 *
 *   // _data/articles.js
 *   import { exponentialCollection, paginationItems } from '@exponentialcms/eleventy';
 *   const articles = exponentialCollection({ client, parentId: 89, classes: ['ng_article'], depth: 3,
 *                                            selection: 'name ... on ng_article { body { xml } }' });
 *   export default async () => paginationItems(await articles());
 */

import type { ExponentialClient } from '@exponentialcms/client';
import { collectChildren, type RequestClient, type SortField, type SortOrder, type WalkedNode, type WalkOptions } from '@exponentialcms/query';
import { safeSlug } from './slug.js';

/**
 * The options of {@link exponentialCollection}. `client`, `parentId` and `selection` are required; the rest go to the
 * cursor walk of `@exponentialcms/query` (`depth` 1, `pageSize` 100, `maxPages` 10 000, `sortField` `PATH`,
 * `sortOrder` `ASC` by default).
 *
 * @example
 * ```ts
 * import type { ExponentialCollectionOptions } from '@exponentialcms/eleventy';
 *
 * const options: ExponentialCollectionOptions = {
 *   client,
 *   parentId: 89,
 *   selection: 'name published ... on ng_article { title }',
 *   classes: ['ng_article'],
 *   depth: 3,
 *   language: 'eng-US',
 *   pageSize: 50,
 *   maxPages: 200,
 *   sortField: 'PUBLISHED',
 *   sortOrder: 'DESC',
 *   signal: AbortSignal.timeout(120_000),
 * };
 * ```
 */
export interface ExponentialCollectionOptions {
  client: Pick<ExponentialClient, 'request'>;
  /** The node the content is below. */
  parentId: number;
  /** The fields of each content; id, remoteId, modified, location { id } and urlAlias are always read. */
  selection: string;
  classes?: string[];
  /** 1 (the default): the children; more: the subtree that deep. */
  depth?: number;
  language?: string;
  pageSize?: number;
  maxPages?: number;
  sortField?: SortField;
  sortOrder?: SortOrder;
  /**
   * Cancels the walk: it goes to every request (a request in flight stops too) and is checked before each page. An
   * abort during a request throws the client's `ExponentialAbortError` (its `cause` is the reason), an abort between
   * pages the reason itself; either way nothing partial is returned.
   */
  signal?: AbortSignal;
}

/**
 * A node of a collection: the fields of the selection, plus `id`, `remoteId`, `modified`, `location { id }` and
 * `urlAlias`, which every walk reads.
 *
 * @example
 * ```ts
 * import type { CollectionNode } from '@exponentialcms/eleventy';
 *
 * type Article = CollectionNode<{ name: string }>;
 * const node: Article = { id: 312, remoteId: 'a1', modified: null, location: { id: 868 }, urlAlias: 'news/hello', name: 'Hello' };
 * ```
 */
export type CollectionNode<T = Record<string, unknown>> = WalkedNode<T & { urlAlias?: string | null }>;

/**
 * A function for a `_data` file (Eleventy calls it once per build) that returns every content below a node, read
 * page by page with cursors. It throws when the walk cannot reach the end (a page without a cursor, a repeated cursor,
 * a node that came twice, more than `maxPages` pages, an error), so the build fails instead of publishing a site with
 * pages missing. The selection is checked like every selection of `@exponentialcms/query`. `signal` cancels it: the
 * walk throws and returns nothing.
 *
 * @param options - See {@link ExponentialCollectionOptions}.
 *
 * @example
 * ```ts
 * import { exponentialCollection, paginationItems } from '@exponentialcms/eleventy';
 *
 * // _data/articles.js
 * const articles = exponentialCollection<{ name: string }>({ client, parentId: 89, classes: ['ng_article'], depth: 3, selection: 'name' });
 * export default async () => paginationItems(await articles());
 *
 * // a build that must not hang: give up after two minutes
 * const bounded = exponentialCollection({ client, parentId: 89, selection: 'name', signal: AbortSignal.timeout(120_000) });
 * ```
 */
export function exponentialCollection<T = Record<string, unknown>>(options: ExponentialCollectionOptions): () => Promise<CollectionNode<T>[]> {
  return () => {
    const walk: WalkOptions = { parentId: options.parentId, selection: `${options.selection} urlAlias` };
    if (options.classes) walk.classes = options.classes;
    if (options.depth !== undefined) walk.depth = options.depth;
    if (options.language !== undefined) walk.language = options.language;
    if (options.pageSize !== undefined) walk.pageSize = options.pageSize;
    if (options.maxPages !== undefined) walk.maxPages = options.maxPages;
    if (options.sortField !== undefined) walk.sortField = options.sortField;
    if (options.sortOrder !== undefined) walk.sortOrder = options.sortOrder;
    const signal = options.signal;
    let client: RequestClient = options.client;
    if (signal) {
      walk.signal = signal;
      // every request of the walk carries the signal, so a page in flight stops at once
      client = { request: (document, variables) => options.client.request(document, variables, { signal }) };
    }
    return collectChildren<T & { urlAlias?: string | null }>(client, walk);
  };
}

/**
 * The options of {@link paginationItems}: `stripPrefix` cuts a leading part of every slug; `missing` decides what
 * happens to a node without a safe slug (its location id, the default, or `skip`).
 *
 * @example
 * ```ts
 * import type { PaginationItemsOptions } from '@exponentialcms/eleventy';
 *
 * const options: PaginationItemsOptions = { stripPrefix: 'showcase/', missing: 'skip' };
 * ```
 */
export interface PaginationItemsOptions {
  /** Cut this prefix of the slug ("showcase/" for content below /showcase). */
  stripPrefix?: string;
  /** What to do with a node without a safe slug (the root, an empty alias): its location id (the default) or skip. */
  missing?: 'location-id' | 'skip';
}

/**
 * The nodes with a safe `slug` made from their `urlAlias` (see {@link safeSlug}), for Eleventy pagination with
 * `size: 1` and a permalink such as `/{{ article.slug }}/`. A node without a safe slug gets its location id, or is
 * left out with `missing: 'skip'`. Throws when two nodes would get the same slug, and when a node already has a field
 * named `slug` (alias it in the selection: `contentSlug: slug`).
 *
 * @param nodes - Nodes with `id`, `location` and `urlAlias`.
 * @param options - See {@link PaginationItemsOptions}.
 *
 * @example
 * ```ts
 * import { paginationItems } from '@exponentialcms/eleventy';
 *
 * const items = paginationItems(
 *   [{ id: 1, location: { id: 70 }, urlAlias: 'showcase/Article Test' }, { id: 2, location: { id: 71 }, urlAlias: '' }],
 *   { stripPrefix: 'showcase/' },
 * );
 * // [{ ..., slug: 'article-test' }, { ..., slug: '71' }]
 * ```
 */
export function paginationItems<T extends { id: number; location: { id: number } | null; urlAlias?: string | null }>(
  nodes: T[],
  options: PaginationItemsOptions = {},
): (T & { slug: string })[] {
  const prefix = options.stripPrefix ? safeSlug(options.stripPrefix) : null;
  const seen = new Map<string, number>();
  const out: (T & { slug: string })[] = [];
  for (const node of nodes) {
    if (Object.hasOwn(node, 'slug')) {
      throw new Error(`exponential: content ${node.id} has a field named slug, which paginationItems() sets; alias it in the selection (contentSlug: slug)`);
    }
    let slug = safeSlug(node.urlAlias);
    if (slug !== null && prefix !== null) {
      slug = slug === prefix ? null : slug.startsWith(`${prefix}/`) ? slug.slice(prefix.length + 1) : slug;
    }
    if (slug === null) {
      if (options.missing === 'skip') continue;
      slug = String(node.location?.id ?? node.id);
    }
    const other = seen.get(slug);
    if (other !== undefined) {
      throw new Error(`exponential: content ${other} and ${node.id} would both be published at ${slug}`);
    }
    seen.set(slug, node.id);
    out.push({ ...node, slug });
  }
  return out;
}
