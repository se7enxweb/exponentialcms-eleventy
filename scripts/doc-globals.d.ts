// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with these files). Each stands for something your own Eleventy site has.
import type { ExponentialClient } from '@exponentialcms/client';
import type { EleventyConfigLike } from '@exponentialcms/eleventy';

declare global {
  /** A client of your site, as `createClient({ url, siteaccess })` makes it (often in exponential.js). */
  const client: ExponentialClient;
  /** The config object Eleventy passes to eleventy.config.js. */
  const eleventyConfig: EleventyConfigLike & { addPlugin(plugin: unknown, options?: unknown): void };
}

export {};
