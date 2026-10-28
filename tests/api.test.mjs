import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEvents } from '../demo/api.mjs';

test('reads the shared /api/v1/events contract', async () => {
  const data = { items: [{ id: 'ev-campusmeet-2026', title: 'CampusMeet' }], total: 1 };
  const result = await loadEvents('http://api:8000/api/v1/', async (url, options) => {
    assert.equal(url, 'http://api:8000/api/v1/events');
    assert.equal(options.headers.Accept, 'application/json');
    return Response.json(data);
  });
  assert.deepEqual(result, data);
});

test('reports API failures', async () => {
  await assert.rejects(loadEvents('http://api/api/v1', async () => new Response(null, { status: 503 })), /HTTP 503/);
});

test('rejects an incompatible catalog format', async () => {
  await assert.rejects(loadEvents('http://api/api/v1', async () => Response.json({ events: [] })), /неверный формат/);
});
