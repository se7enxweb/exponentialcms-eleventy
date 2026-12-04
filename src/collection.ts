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
import { collectChildren, type SortField, type SortOrder, type WalkedNode, type WalkOptions } from '@exponentialcms/query';
import { safeSlug } from './slug.js';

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
}

/** A node of a collection: the selection, the fields every walk reads, and urlAlias. */
export type CollectionNode<T = Record<string, unknown>> = WalkedNode<T & { urlAlias?: string | null }>;

/**
 * A function for a _data file (Eleventy calls it once per build) that returns every content below the node. It throws
 * when the walk does not reach the end.
 *
 *   export default exponentialCollection({ client, parentId: 89, selection: 'name', depth: 2 });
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
    return collectChildren<T & { urlAlias?: string | null }>(options.client, walk);
  };
}

export interface PaginationItemsOptions {
  /** Cut this prefix of the slug ("showcase/" for content below /showcase). */
  stripPrefix?: string;
  /** What to do with a node without a safe slug (the root, an empty alias): its location id (the default) or skip. */
  missing?: 'location-id' | 'skip';
}

/**
 * The nodes with a safe `slug` from their urlAlias, for pagination with `size: 1` and a permalink such as
 * "/{{ article.slug }}/". Throws when two nodes would get the same slug, and when a node already has a field named slug (alias it).
 *
 *   paginationItems(nodes, { stripPrefix: 'showcase/' }); // [{ ...node, slug: 'article-test' }]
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
