import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SellerApi } from '../src/services/client';

const reply = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { headers: { 'Content-Type': 'application/json' } });
const session = { accessToken: 'test-access', refreshToken: 'test-refresh', user: { id: 'owner', fullName: 'Seller' } };
let storage: Map<string, string>;
beforeEach(() => {
  storage = new Map();
  vi.stubGlobal('window', { localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  } });
});
afterEach(() => vi.unstubAllGlobals());

it('aborts outstanding requests and does not return old account data after logout', async () => {
  let finish!: (response: Response) => void;
  let signal: AbortSignal | undefined;
  const api = new SellerApi('http://test/api', async (url, init) => {
    if (url.endsWith('/auth/login')) return reply(session);
    if (url.endsWith('/auth/logout')) return reply(null);
    signal = init?.signal as AbortSignal;
    return new Promise<Response>(resolve => { finish = resolve; });
  });
  await api.login('seller', 'password');
  const request = api.get('/seller/stores');
  const rejected = expect(request).rejects.toThrow('Phiên');
  await vi.waitFor(() => expect(signal).toBeDefined());
  await api.logout();
  finish(reply([{ id: 'private-store' }]));
  await rejected;
  expect(signal?.aborted).toBe(true);
});

it('keeps web signed out across reload even if server logout fails', async () => {
  storage.set('unrelated-preference', 'keep');
  const api = new SellerApi('http://test/api', async url => {
    if (url.endsWith('/auth/login')) return reply(session);
    throw new Error('offline');
  });
  await api.login('seller', 'password');
  await expect(api.logout()).rejects.toThrow();
  const fetcher = vi.fn(async () => reply(session));
  const reloaded = new SellerApi('http://test/api', fetcher);
  await expect(reloaded.restoreSession()).resolves.toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
  expect(storage.get('unrelated-preference')).toBe('keep');
});

it.each(['password', 'google'])('allows explicit %s login after logout without keeping old account data', async method => {
  const api = new SellerApi('http://test/api', async () => reply(session));
  await api.login('seller', 'password');
  await api.logout();
  const user = method === 'password' ? await api.login('seller', 'password') : await api.googleLogin('google-token');
  expect(user?.id).toBe('owner');
  const reloaded = new SellerApi('http://test/api', async () => reply(session));
  await expect(reloaded.restoreSession()).resolves.toMatchObject({ id: 'owner' });
});

it('does not remove the signed-out marker for a failed login or pending Google link', async () => {
  let loginFails = false;
  const api = new SellerApi('http://test/api', async url => {
    if (url.endsWith('/auth/logout')) return reply(null);
    if (url.endsWith('/auth/google')) return reply({ requiresPassword: true });
    if (loginFails) throw new Error('wrong password');
    return reply(session);
  });
  await api.login('seller', 'password');
  await api.logout();
  loginFails = true;
  await expect(api.login('seller', 'wrong')).rejects.toThrow();
  await expect(api.googleLogin('google-token')).resolves.toBeNull();
  const fetcher = vi.fn(async () => reply(session));
  await expect(new SellerApi('http://test/api', fetcher).restoreSession()).resolves.toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
});

it('revokes the native refresh credential and clears both tokens even if the server fails', async () => {
  let lastHeaders: Headers | undefined;
  const api = new SellerApi('http://test/api', async (url, init) => {
    if (url.endsWith('/auth/login')) return reply(session);
    lastHeaders = new Headers(init?.headers);
    if (url.endsWith('/auth/logout')) {
      expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: 'test-refresh' });
      throw new Error('offline');
    }
    return reply(null);
  }, true);
  await api.login('seller', 'password');
  await expect(api.logout()).rejects.toThrow();
  await expect(api.restoreSession()).resolves.toBeNull();
  await api.get('/probe');
  expect(lastHeaders?.has('Authorization')).toBe(false);
});
