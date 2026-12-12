import test from 'node:test';
import assert from 'node:assert/strict';

function b64url(obj: unknown) {
  return Buffer.from(JSON.stringify(obj)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const jwt = (exp: number) => `${b64url({ alg: 'HS256' })}.${b64url({ exp })}.sig`;

// Minimal browser shims; api.ts reads window/localStorage/document at import time.
const store = new Map<string, string>();
(globalThis as any).window = {};
(globalThis as any).document = { addEventListener() {}, visibilityState: 'visible' };
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const api = await import('../api.ts');

test('tokenExpiry reads exp and tolerates garbage', () => {
  assert.equal(api.tokenExpiry(jwt(1234)), 1234);
  assert.equal(api.tokenExpiry('nope'), null);
  assert.equal(api.tokenExpiry(null), null);
});

test('refreshAccessToken stores rotated tokens (single flight)', async () => {
  store.clear();
  store.set('log2def_token', jwt(1));
  store.set('log2def_refresh', 'old-refresh');
  let calls = 0;
  (globalThis as any).fetch = async (_url: string, init: any) => {
    calls++;
    assert.equal(JSON.parse(init.body).refresh, 'old-refresh');
    return { ok: true, status: 200, json: async () => ({ access: jwt(9999999999), refresh: 'new-refresh' }) };
  };
  const [a, b] = await Promise.all([api.refreshAccessToken(), api.refreshAccessToken()]);
  assert.deepEqual([a, b, calls], [true, true, 1]);
  assert.equal(store.get('log2def_refresh'), 'new-refresh');
});

test('rejected refresh ends the session but network failure keeps it', async () => {
  store.clear();
  store.set('log2def_token', jwt(1));
  store.set('log2def_refresh', 'r');
  (globalThis as any).fetch = async () => { throw new Error('offline'); };
  assert.equal(await api.refreshAccessToken(), false);
  assert.equal(store.get('log2def_refresh'), 'r');
  (globalThis as any).fetch = async () => ({ ok: false, status: 401, json: async () => ({}) });
  assert.equal(await api.refreshAccessToken(), false);
  assert.equal(store.has('log2def_token'), false);
  assert.equal(store.has('log2def_refresh'), false);
});
