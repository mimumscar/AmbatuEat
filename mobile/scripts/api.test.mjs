import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request, listPath, detailPath, ApiError, retryAt } from '../src/aero/api.js';
const response = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
test('public catalog keeps backend IDs, pagination and null fields', async () => {
  const fixture = JSON.parse(readFileSync(new URL('../src/aero/fixtures/restaurants.json', import.meta.url)));
  const body = await request('https://catalog.example.test', listPath('Gudeg & nasi', 2), { fetcher: async url => {
    assert.equal(new URL(url).searchParams.get('q'), 'Gudeg & nasi');
    assert.equal(new URL(url).searchParams.get('page'), '2');
    return response(fixture);
  }});
  assert.deepEqual(body, fixture);
  assert.equal(body.data[0].photo_url, null);
  assert.equal(body.data[0].is_verified, false);
});
test('detail keeps nested menus and null nutrition with no fabricated zero', async () => {
  const fixture = JSON.parse(readFileSync(new URL('../src/aero/fixtures/restaurant-detail.json', import.meta.url)));
  const body = await request('https://catalog.example.test', detailPath('resto/custom'), { fetcher: async url => { assert.ok(url.endsWith('resto%2Fcustom')); return response(fixture); }});
  assert.equal(body.data.menus[0].nutrition, null);
  assert.equal(body.data.menus[0].price.amount, 25000);
});
test('empty catalog is a successful response, not an error', async () => {
  const body = await request('', '/api/restaurants', { fetcher: async () => response({ data: [], meta: { total: 0 } }) });
  assert.deepEqual(body.data, []);
});
for (const status of [400, 401, 403, 404, 429, 500]) test(`HTTP ${status} retains request ID and helpful error`, async () => {
  await assert.rejects(request('', '/api/restaurants', { fetcher: async () => response({ error: { request_id: 'req-123' } }, status, { 'Retry-After': '2' }) }), e => e instanceof ApiError && e.status === status && e.requestId === 'req-123' && (status !== 429 || e.retryAt > Date.now()));
});
test('Retry-After understands both HTTP date and seconds', () => {
  assert.equal(retryAt('120', 1000), 121000);
  assert.equal(retryAt('Wed, 21 Oct 2015 07:28:00 GMT', 0), Date.parse('2015-10-21T07:28:00Z'));
});
test('timeout and offline errors are distinct and retryable', async () => {
  await assert.rejects(request('', '/', { fetcher: async () => { throw new TypeError('network'); } }), /Tidak tersambung/);
  await assert.rejects(request('', '/', { timeout: 10, fetcher: (_, { signal }) => new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new Error('abort')))) }), /Waktu tunggu habis/);
});
test('navigation cancellation aborts the underlying request', async () => {
  const controller = new AbortController();
  const pending = request('', '/', { signal: controller.signal, fetcher: (_, { signal }) => new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new Error('cancelled')))) });
  controller.abort();
  await assert.rejects(pending, /cancelled/);
});
test('invalid payload cannot masquerade as a successful empty catalog', async () => {
  await assert.rejects(request('', '/', { fetcher: async () => response({ message: 'wrong schema' }) }), /Format data belum cocok/);
});
