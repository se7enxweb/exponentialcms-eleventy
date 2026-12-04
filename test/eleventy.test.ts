import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRichText } from '@exponentialcms/richtext';
import { exponentialCollection, exponentialGlobalData, exponentialPlugin, imageHtml, paginationItems, safeSlug, type EleventyConfigLike } from '../src/index.js';

type Fn = (...args: unknown[]) => unknown;

function fakeConfig(): EleventyConfigLike & { filters: Map<string, Fn>; shortcodes: Map<string, Fn>; data: Map<string, unknown> } {
  const filters = new Map<string, Fn>();
  const shortcodes = new Map<string, Fn>();
  const data = new Map<string, unknown>();
  return {
    filters,
    shortcodes,
    data,
    addFilter: (name, callback) => void filters.set(name, callback as unknown as Fn),
    addAsyncShortcode: (name, callback) => void shortcodes.set(name, callback as unknown as Fn),
    addGlobalData: (name, value) => void data.set(name, value),
  };
}

const XML = '<section><paragraph>Hi <link node_id="5">there</link> &lt;script&gt;</paragraph><paragraph><link url="javascript:alert(1)">x</link></paragraph></section>';

test('the rich text filters render escaped HTML and Markdown with the link resolver', () => {
  const config = fakeConfig();
  exponentialPlugin(config, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}/` : null) });
  const html = config.filters.get('expRichText');
  assert.ok(html);
  const out = String(html(XML));
  assert.match(out, /<a href="\/node\/5\/">there<\/a>/);
  assert.match(out, /&lt;script&gt;/);
  assert.doesNotMatch(out, /javascript:/);
  assert.equal(html({ xml: XML }), out);
  assert.equal(html(parseRichText(XML)), out);
  assert.equal(html(null), '');
  assert.match(String(config.filters.get('expRichTextMarkdown')?.({ xml: XML })), /\[there\]\(\/node\/5\/\)/);
  assert.equal(config.shortcodes.size, 0, 'no shortcode without a client');
});

test('expImage escapes every attribute and drops unsafe addresses', () => {
  const image = {
    alt: 'A "quoted" <alt>',
    variations: [
      { alias: 'i480', url: '/var/i480.jpg?a=1&b=2', width: 480, height: 320 },
      { alias: 'i1200', url: 'https://cdn.example.com/i1200.jpg', width: 1200, height: 800 },
      { alias: 'bad', url: 'javascript:alert(1)', width: 1, height: 1 },
    ],
  };
  const out = imageHtml(image, 'i480', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw" onerror="x', class: 'a"b' });
  assert.equal(
    out,
    '<img src="/var/i480.jpg?a=1&amp;b=2" alt="A &quot;quoted&quot; &lt;alt&gt;" width="480" height="320" srcset="/var/i480.jpg?a=1&amp;b=2 480w, https://cdn.example.com/i1200.jpg 1200w" sizes="100vw&quot; onerror=&quot;x" loading="lazy" class="a&quot;b">',
  );
  assert.equal(imageHtml(image, 'bad'), '');
  assert.equal(imageHtml(image, 'missing'), '');
  assert.equal(imageHtml(null, 'i480'), '');
  assert.match(imageHtml({ variations: image.variations }, 'i1200', { alt: 'fallback', loading: 'eager' }), /alt="fallback".*loading="eager"/);
  const config = fakeConfig();
  exponentialPlugin(config);
  assert.equal(config.filters.get('expImage')?.(image, 'i1200'), imageHtml(image, 'i1200'));
});

test('the async shortcode reads a rich text field as a variable query, once per key', async () => {
  const calls: { document: string; variables: Record<string, unknown> | undefined }[] = [];
  const client = {
    async request<T>(document: string, variables?: Record<string, unknown>): Promise<T> {
      calls.push({ document, variables });
      if (variables?.['id'] === 404) return { node: null } as T;
      return { node: { body: { xml: XML } } } as T;
    },
  };
  const config = fakeConfig();
  exponentialPlugin(config, { client, globalData: { site: { document: '{ siteaccess { name } }' } } });
  const shortcode = config.shortcodes.get('expNodeRichText');
  assert.ok(shortcode);
  const [a, b] = await Promise.all([shortcode(215, 'ng_article', 'body'), shortcode(215, 'ng_article', 'body')]);
  assert.equal(a, b);
  assert.match(String(a), /<p>Hi there &lt;script&gt;<\/p>/);
  assert.equal(calls.length, 1);
  assert.match(calls[0]?.document ?? '', /\.\.\. on ng_article \{ body \{ xml \} \}/);
  assert.deepEqual(calls[0]?.variables, { id: 215 });
  await shortcode(215, 'ng_article', 'body', 'eng-GB');
  assert.deepEqual(calls[1]?.variables, { id: 215, language: 'eng-GB' });
  await assert.rejects(shortcode(215, 'ng_article', 'body } evil {') as Promise<unknown>, TypeError);
  await assert.rejects(shortcode('215', 'ng_article', 'body') as Promise<unknown>, TypeError);
  await assert.rejects(shortcode(404, 'ng_article', 'body') as Promise<unknown>, /cannot be read/);
  await assert.rejects(shortcode(404, 'ng_article', 'body') as Promise<unknown>, /cannot be read/);
  assert.equal(calls.filter((c) => c.variables?.['id'] === 404).length, 2, 'a failed key is asked again');
  const site = config.data.get('site');
  assert.equal(typeof site, 'function');
  await (site as () => Promise<unknown>)();
  assert.equal(calls.at(-1)?.document, '{ siteaccess { name } }');
  assert.deepEqual(await exponentialGlobalData(client, '{ a }', { x: 1 })(), { node: { body: { xml: XML } } });
});

const page = (nodes: unknown[], next: string | null) => ({ children: { pageInfo: { hasNextPage: next !== null, endCursor: next }, nodes } });
const node = (id: number, urlAlias: string | null) => ({ id, remoteId: `r${id}`, modified: 'm', location: { id: id + 10 }, urlAlias, name: `N${id}` });

test('a collection walks every page and asks for urlAlias', async () => {
  const pages = [page([node(1, 'showcase/a')], 'c1'), page([node(2, 'showcase/b')], null)];
  const calls: Record<string, unknown>[] = [];
  const client = { request: async <T>(document: string, variables?: Record<string, unknown>) => (calls.push({ document, ...variables }), pages.shift() as T) };
  const nodes = await exponentialCollection({ client, parentId: 89, selection: 'name', classes: ['ng_article'], depth: 3, language: 'eng-GB', pageSize: 1, maxPages: 5, sortField: 'NAME', sortOrder: 'DESC' })();
  assert.deepEqual(nodes.map((n) => n.id), [1, 2]);
  assert.match(String(calls[0]?.['document']), /name urlAlias/);
  assert.deepEqual([calls[0]?.['classes'], calls[0]?.['depth'], calls[0]?.['language'], calls[0]?.['first'], calls[0]?.['sortField'], calls[1]?.['after']], [['ng_article'], 3, 'eng-GB', 1, 'NAME', 'c1']);
});

test('a collection whose walk does not reach the end throws (the build fails)', async () => {
  const repeated = [page([node(1, 'a')], 'c1'), page([node(2, 'b')], 'c1')];
  const client = { request: async <T>() => repeated.shift() as T };
  await assert.rejects(exponentialCollection({ client, parentId: 89, selection: 'name' })(), /repeated the cursor/);
  const failing = { request: async () => Promise.reject(new Error('HTTP 502')) };
  await assert.rejects(exponentialCollection({ client: failing, parentId: 89, selection: 'name' })(), /502/);
  await assert.rejects(exponentialCollection({ client, parentId: 89, selection: 'name } evil {' })(), TypeError);
  await assert.rejects(exponentialCollection({ client, parentId: 0, selection: 'name' })(), TypeError);
});

test('a collection passes its signal to every request and stops between pages', async () => {
  const pages = [page([node(1, 'a')], 'c1'), page([node(2, 'b')], 'c2'), page([node(3, 'c')], null)];
  const controller = new AbortController();
  const signals: (AbortSignal | undefined)[] = [];
  const client = {
    request: async <T>(_document: string, _variables?: Record<string, unknown>, options?: { signal?: AbortSignal }) => {
      signals.push(options?.signal);
      if (signals.length === 1) controller.abort(new Error('the build was stopped'));
      return pages.shift() as T;
    },
  };
  await assert.rejects(exponentialCollection({ client, parentId: 89, selection: 'name', signal: controller.signal })(), /the build was stopped/);
  assert.equal(signals.length, 1, 'no request after the abort');
  assert.equal(signals[0], controller.signal, 'the request carried the signal');
  // an already aborted signal sends nothing
  const none: unknown[] = [];
  const idle = { request: async <T>() => (none.push(1), page([], null) as T) };
  await assert.rejects(exponentialCollection({ client: idle, parentId: 89, selection: 'name', signal: AbortSignal.abort(new Error('stop')) })(), /stop/);
  assert.equal(none.length, 0);
});

test('Markdown of rich text encodes a link address with a parenthesis (current richtext)', () => {
  const config = fakeConfig();
  exponentialPlugin(config);
  const md = String(config.filters.get('expRichTextMarkdown')?.('<section><paragraph><link href="https://en.wikipedia.org/wiki/Foo_(bar)">x</link></paragraph></section>'));
  assert.match(md, /\[x\]\(https:\/\/en\.wikipedia\.org\/wiki\/Foo_%28bar%29\)/);
});

test('safeSlug keeps safe path segments only', () => {
  assert.equal(safeSlug('Showcase/Article Test'), 'showcase/article-test');
  assert.equal(safeSlug('../../etc/passwd'), 'etc/passwd');
  assert.equal(safeSlug('%2e%2e/%2E%2E/x'), 'x');
  assert.equal(safeSlug('a/%2Fb'), 'a/b');
  assert.equal(safeSlug('Crème Brûlée'), 'creme-brulee');
  assert.equal(safeSlug('a\\b//c'), 'a/b/c');
  assert.equal(safeSlug('<script>'), 'script');
  assert.equal(safeSlug('{{constructor}}'), 'constructor');
  assert.equal(safeSlug(''), null);
  assert.equal(safeSlug('..'), null);
  assert.equal(safeSlug(undefined), null);
  assert.equal(safeSlug('x'.repeat(300))?.length, 100);
});

test('paginationItems adds slugs, strips a prefix and refuses duplicates', () => {
  const items = paginationItems([node(1, 'showcase/a'), node(2, ''), node(3, 'showcase')], { stripPrefix: 'showcase/' });
  assert.deepEqual(items.map((i) => i.slug), ['a', '12', '13']);
  assert.equal(items[0]?.name, 'N1');
  assert.deepEqual(paginationItems([node(1, ''), node(2, 'b')], { missing: 'skip' }).map((i) => i.slug), ['b']);
  assert.throws(() => paginationItems([node(1, 'A b'), node(2, 'a-b')]), /would both be published at a-b/);
});

test('review: sizes only as positive integers, own fields only, slug is reserved', async () => {
  const variations = (width: unknown, height: unknown) => [{ alias: 'a', url: '/a.jpg', width, height }] as never;
  assert.equal(imageHtml({ variations: variations(480, 320) }, 'a'), '<img src="/a.jpg" alt="" width="480" height="320" loading="lazy">');
  for (const [w, h] of [[0, -1], [1.5, Number.NaN], ['480" onload="x', { toString: () => '1' }]]) {
    const out = imageHtml({ variations: variations(w, h) }, 'a');
    assert.equal(out, '<img src="/a.jpg" alt="" loading="lazy">', JSON.stringify([w, h]));
  }
  const calls: string[] = [];
  const client = { request: async <T>(document: string) => (calls.push(document), { node: {} } as T) };
  const config = fakeConfig();
  exponentialPlugin(config, { client });
  const shortcode = config.shortcodes.get('expNodeRichText');
  assert.equal(await shortcode?.(1, 'ng_article', 'constructor'), '');
  assert.equal(await shortcode?.(1, 'ng_article', '__proto__'), '');
  assert.throws(() => paginationItems([node(1, 'a'), { ...node(2, 'b'), slug: 'x' }]), /field named slug, which paginationItems\(\) sets/);
});
