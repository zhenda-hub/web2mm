import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publish } from '../.github/stores.mjs';

const env = new Proxy({}, { get: () => 'mock' });
const zip = Buffer.from('test package');

test('missing credentials skip only automatic submissions', async () => {
  assert.equal(await publish('edge', {}, zip), false);
  await assert.rejects(publish('chrome', { GITHUB_EVENT_NAME: 'workflow_dispatch' }, zip));
});

test('Chrome waits for upload before publishing', async t => {
  const replies = [{ access_token: 'test' }, { uploadState: 'IN_PROGRESS' },
    { lastAsyncUploadState: 'SUCCEEDED' }, {}];
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json(replies.shift()));
  assert.ok(await publish('chrome', env, zip));
  assert.equal(api.mock.calls[1].arguments[1].body, zip);
  assert.match(api.mock.calls[3].arguments[0], /:publish$/);
});

test('Edge checks upload and submission operations', async t => {
  const api = t.mock.method(globalThis, 'fetch', async (url, options) =>
    options.method === 'POST' ? new Response(null, { status: 202, headers: { Location: 'op' } })
      : Response.json({ status: 'Succeeded' }));
  assert.ok(await publish('edge', env, zip));
  assert.equal(api.mock.calls[0].arguments[1].body, zip);
  assert.match(api.mock.calls[3].arguments[0], /submissions\/operations\/op$/);
});

test('failed upload never publishes', async t => {
  const api = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  await assert.rejects(publish('edge', env, zip));
  assert.equal(api.mock.callCount(), 1);
});

test('Edge draft only validates the upload without submitting for review', async t => {
  const api = t.mock.method(globalThis, 'fetch', async (url, options) =>
    options.method === 'POST' ? new Response(null, { status: 202, headers: { Location: 'op' } })
      : Response.json({ status: 'Succeeded' }));
  assert.ok(await publish('edge', { EDGE_PRODUCT_ID: 'mock', EDGE_CLIENT_ID: 'mock',
    EDGE_API_KEY: 'mock', DRAFT_ONLY: 'true' }, zip));
  assert.equal(api.mock.callCount(), 2);
});
