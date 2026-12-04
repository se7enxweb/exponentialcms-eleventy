/**
 * A stand-in for Eleventy's config object and its build loop, for the examples: it records what a plugin registers
 * (filters, async shortcodes, global data) and lets an example call them the way Eleventy does while it renders.
 * Eleventy itself is not installed in this repository; the package never imports it (EleventyConfigLike is
 * structural), so the stand-in exercises exactly the calls a real build makes.
 */
import type { EleventyConfigLike } from '@exponentialcms/eleventy';

type Fn = (...args: never[]) => unknown;

export interface FakeEleventy extends EleventyConfigLike {
  filters: Map<string, Fn>;
  shortcodes: Map<string, Fn>;
  globalData: Map<string, unknown>;
  addPlugin(plugin: (config: EleventyConfigLike, options?: never) => void, options?: unknown): void;
  /** Calls a filter as a template would: `{{ value | name(args) }}`. */
  filter(name: string, ...args: unknown[]): unknown;
  /** Calls an async shortcode as a template would: `{% name args %}`. */
  shortcode(name: string, ...args: unknown[]): Promise<unknown>;
  /** Resolves a global data entry as Eleventy does at the start of a build (a function is called once). */
  data(name: string): Promise<unknown>;
}

export function fakeEleventy(): FakeEleventy {
  const filters = new Map<string, Fn>();
  const shortcodes = new Map<string, Fn>();
  const globalData = new Map<string, unknown>();
  const config: FakeEleventy = {
    filters,
    shortcodes,
    globalData,
    addFilter: (name, callback) => void filters.set(name, callback),
    addAsyncShortcode: (name, callback) => void shortcodes.set(name, callback),
    addGlobalData: (name, value) => void globalData.set(name, value),
    addPlugin: (plugin, options) => plugin(config, options as never),
    filter: (name, ...args) => {
      const f = filters.get(name);
      if (!f) throw new Error(`no filter ${name}`);
      return (f as (...a: unknown[]) => unknown)(...args);
    },
    shortcode: async (name, ...args) => {
      const f = shortcodes.get(name);
      if (!f) throw new Error(`no shortcode ${name}`);
      return (f as (...a: unknown[]) => unknown)(...args);
    },
    data: async (name) => {
      const value = globalData.get(name);
      return typeof value === 'function' ? (value as () => unknown)() : value;
    },
  };
  return config;
}

/** Content of a small site for the walk: 7 articles below node 89, served in pages with real cursors. */
export const articles = Array.from({ length: 7 }, (_, i) => ({
  id: 300 + i,
  remoteId: `article-${i}`,
  modified: `2026-11-0${i + 1}T09:00:00+00:00`,
  location: { id: 800 + i },
  urlAlias: `showcase/Article ${i + 1}`,
  name: `Article ${i + 1}`,
  body: { xml: `<section><paragraph>Text of article ${i + 1}.</paragraph></section>` },
}));

/** A handler for the walk's query (ExponentialWalkChildren): `first`/`after` cursors over `articles`. */
export function walkPage(variables: Record<string, unknown> | undefined): { children: unknown } {
  const first = Number(variables?.['first'] ?? 100);
  const after = typeof variables?.['after'] === 'string' ? Number(atob(variables['after'])) : 0;
  const nodes = articles.slice(after, after + first);
  const end = after + nodes.length;
  return { children: { pageInfo: { hasNextPage: end < articles.length, endCursor: end < articles.length ? btoa(String(end)) : null }, nodes } };
}
