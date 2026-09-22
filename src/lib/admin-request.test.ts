import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminRequest } from './admin-request.ts';

test('admin saves distinguish success, validation errors, expired sessions, and lost connections', async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async () => new Response(JSON.stringify({ id: 'saved' }), { status: 201 });
  assert.deepEqual(await adminRequest('/test', { method: 'POST' }), { id: 'saved' });
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Title is required' }), { status: 400 });
  await assert.rejects(adminRequest('/test', {}), /Title is required/);
  globalThis.fetch = async () => new Response('', { status: 401 });
  await assert.rejects(adminRequest('/test', {}), /session has expired/);
  globalThis.fetch = async () => new Response('', { status: 403 });
  await assert.rejects(adminRequest('/test', {}), /do not have permission/);
  globalThis.fetch = async () => new Response('<html>Server error</html>', { status: 500 });
  await assert.rejects(adminRequest('/test', {}), /Could not save/);
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(adminRequest('/test', {}), /Your changes are still here/);
});
