# Rebuilds on content changes (deep dive)

**What this is.** How to rebuild an Eleventy site when editors publish in Exponential: a webhook, a small route that
verifies it, and your host's build hook. **When to use it.** Any static site whose content changes.

Quick example, a verifying route that triggers a build (any runtime with Web `Request`):

```ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';

const receive = createWebhookReceiver({
  secret: process.env['EXPONENTIAL_WEBHOOK_SECRET'] ?? 'set-me',
  invalidate: async () => {
    const response = await fetch(process.env['BUILD_HOOK_URL'] ?? 'https://build.invalid', { method: 'POST' });
    if (!response.ok) throw new Error(`build hook answered ${response.status}`); // Exponential retries the delivery
  },
});
export async function POST(incoming: Request): Promise<Response> {
  return webhookResponse(await receive(incoming));
}
```

## Why not point the webhook at the build hook directly

A build hook URL is an unsigned trigger: anybody who learns it can start builds. Exponential's webhooks are signed
(HMAC-SHA-256 over the timestamp and the body). A route in between verifies the signature, drops duplicate deliveries
and answers Exponential properly, so failed builds are retried by the server. Host it as a serverless function of
your static host (Netlify Functions, Vercel Functions, Cloudflare Workers) or anywhere that runs `fetch`.

## Set up the webhook

```bash
./console exp:graphql:webhooks --add=static --url=https://www.example.com/api/rebuild \
    --events=publish,update,move,hide,reveal,trash,delete --apply
```

The command prints the signing secret once: store it as `EXPONENTIAL_WEBHOOK_SECRET` of the route.

## Fewer builds

Every publish triggers a build. To build less:

| Technique | How |
|---|---|
| filter by class | `--classes=ng_article,folder` on the webhook |
| filter by subtree | the webhook's `SubtreeList[]` setting |
| skip events in the route | check `event.classIdentifier` in `invalidate` and return without calling the hook |
| debounce | most build hosts collapse queued builds; otherwise queue in the route and call the hook at most once a minute |

## Scheduled builds instead

A nightly build (a cron job of your CI or host) needs no route at all. It is fine for content that may wait a day.

## What a rebuild reads

The whole site again: every collection walks its content from the start. There is no incremental mode in this
package; the walk is cheap compared with Eleventy's own build for most sites (see [performance.md](performance.md)).
