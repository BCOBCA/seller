import { expect, it } from 'vitest';
import { SellerApi } from '../src/services/client';
const reply = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { 'Content-Type': 'application/json' } });
it('uses Google login with native transport and reuses the seller session', async () => {
  const api = new SellerApi('http://local.test/api', async (url, init) => {
    if (url.endsWith('/auth/google')) {
      expect(new Headers(init?.headers).get('X-Client-Platform')).toBe('native');
      expect(JSON.parse(String(init?.body))).toMatchObject({ idToken: 'google-token', application: 'seller', password: 'existing-password' });
      return reply({ accessToken: 'session-token', refreshToken: 'native-refresh', user: { id: 'owner', fullName: 'Seller' } });
    }
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer session-token');
    return reply([]);
  }, true);
  expect(await api.googleLogin('google-token', 'existing-password')).toEqual({ id: 'owner', fullName: 'Seller' });
  await api.get('/seller/stores');
});
it('keeps the link-password step separate from an authenticated session', async () => {
  const api = new SellerApi('http://local.test/api', async (_url, init) => {
    expect(init?.credentials).toBe('include');
    return reply({ requiresPassword: true });
  });
  await expect(api.googleLogin('google-token')).resolves.toBeNull();
});
