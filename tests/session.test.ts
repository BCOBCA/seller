import { afterEach, describe, expect, it, vi } from 'vitest';
import { SellerApi } from '../src/services/client';

const reply = (data: unknown, status = 200) => new Response(JSON.stringify({ success: status < 400, data, message: 'Session rejected' }), { status, headers: { 'Content-Type': 'application/json' } });
const session = (token = 'initial', id = 'owner', expiresAt = new Date(Date.now() + 3600000).toISOString()) => ({ accessToken: token, expiresAt, refreshToken: 'native-refresh', user: { id, fullName: 'Seller' } });
const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; };
afterEach(() => vi.useRealTimers());

describe('seller session renewal', () => {
  it('preserves the withdrawal idempotency key after token renewal', async () => {
    const seen: string[] = [];
    const api = new SellerApi('http://localhost/api', async (url,init) => {
      if (url.endsWith('/auth/login')) return reply(session());
      if (url.endsWith('/auth/refresh')) return reply(session('renewed'));
      seen.push(new Headers(init?.headers).get('Idempotency-Key') ?? '');
      return new Headers(init?.headers).get('Authorization') === 'Bearer initial' ? new Response(null,{status:401}) : reply({id:'withdrawal'});
    });
    await api.login('seller','password');
    await expect(api.post('/seller/stores/shop/withdrawals',{amount:50000},'same-key')).resolves.toEqual({id:'withdrawal'});
    expect(seen).toEqual(['same-key','same-key']);
  });
  it.each(['Seller', 'Admin', 'SuperAdmin'])('supports a single %s role and keeps store access after renewal', async role => {
    const api = new SellerApi('http://localhost/api', async url => {
      if (url.endsWith('/auth/login')) return reply({ ...session('initial', 'owner', new Date(Date.now() - 1000).toISOString()), user: { id: 'owner', fullName: 'Seller', roles: [role] } });
      if (url.endsWith('/auth/refresh')) return reply({ ...session('renewed'), user: { id: 'owner', fullName: 'Seller', roles: [role] } });
      return reply([{ id: 'owned-store', name: 'Owned store' }]);
    });
    expect(await api.login('seller', 'test-only-password')).toEqual({ id: 'owner', fullName: 'Seller' });
    await expect(api.get('/seller/stores')).resolves.toEqual([{ id: 'owned-store', name: 'Owned store' }]);
  });

  it('refreshes one time for simultaneous empty 401s and retries with the new bearer', async () => {
    let refreshes = 0;
    const refresh = deferred<Response>();
    const api = new SellerApi('http://localhost/api', async (url, init) => {
      if (url.endsWith('/auth/login')) return reply(session());
      if (url.endsWith('/auth/refresh')) { refreshes++; return refresh.promise; }
      return new Headers(init?.headers).get('Authorization') === 'Bearer initial' ? new Response(null, { status: 401 }) : reply(['restored']);
    });
    await api.login('seller', 'password');
    const requests = Promise.all([api.get('/seller/stores'), api.get('/notifications')]);
    await vi.waitFor(() => expect(refreshes).toBe(1));
    refresh.resolve(reply(session('renewed')));
    await expect(requests).resolves.toEqual([['restored'], ['restored']]);
    expect(refreshes).toBe(1);
  });

  it('reuses a newly refreshed token when an older 401 arrives late', async () => {
    const late = deferred<Response>(); let refreshes = 0;
    const api = new SellerApi('http://localhost/api', async (url, init) => {
      if (url.endsWith('/auth/login')) return reply(session());
      if (url.endsWith('/auth/refresh')) { refreshes++; return reply(session('renewed')); }
      const old = new Headers(init?.headers).get('Authorization') === 'Bearer initial';
      if (old && url.endsWith('/late')) return late.promise;
      return old ? new Response(null, { status: 401 }) : reply('ok');
    });
    await api.login('seller', 'password');
    const pending = api.get('/late');
    await expect(api.get('/first')).resolves.toBe('ok');
    late.resolve(new Response(null, { status: 401 }));
    await expect(pending).resolves.toBe('ok'); expect(refreshes).toBe(1);
  });

  it('expires the session globally if the refresh cookie is rejected', async () => {
    const expired = vi.fn();
    const api = new SellerApi('http://localhost/api', async url => url.endsWith('/auth/login') ? reply(session()) : new Response(null, { status: 401 }));
    api.onSessionExpired(expired);
    await api.login('seller', 'password');
    await expect(api.get('/notifications')).rejects.toMatchObject({ status: 401 });
    expect(expired).toHaveBeenCalledTimes(1);
    await api.ensureFreshSession(); expect(expired).toHaveBeenCalledTimes(1);
  });

  it('does not loop when the retried request still returns 401', async () => {
    let refreshes = 0; const expired = vi.fn();
    const api = new SellerApi('http://localhost/api', async url => {
      if (url.endsWith('/auth/login')) return reply(session());
      if (url.endsWith('/auth/refresh')) { refreshes++; return reply(session('renewed')); }
      return new Response(null, { status: 401 });
    });
    api.onSessionExpired(expired); await api.login('seller', 'password');
    await expect(api.get('/seller/stores')).rejects.toMatchObject({ status: 401 });
    expect(refreshes).toBe(1); expect(expired).toHaveBeenCalledTimes(1);
  });

  it('restores from the HttpOnly cookie without putting web refresh tokens in the body', async () => {
    let calls = 0;
    const api = new SellerApi('http://localhost/api', async (url, init) => {
      calls++; expect(url).toContain('/auth/session'); expect(init?.credentials).toBe('include');
      expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: null });
      return reply(session('restored'));
    });
    await expect(Promise.all([api.restoreSession(), api.restoreSession()])).resolves.toEqual([{ id: 'owner', fullName: 'Seller' }, { id: 'owner', fullName: 'Seller' }]);
    expect(calls).toBe(1);
  });

  it('proactively refreshes near expiry and backs off temporary failures without signing out', async () => {
    vi.useFakeTimers(); let refreshes = 0; const expired = vi.fn();
    const api = new SellerApi('http://localhost/api', async url => {
      if (url.endsWith('/auth/login')) return reply(session('initial', 'owner', new Date(Date.now() + 30000).toISOString()));
      if (url.endsWith('/auth/refresh')) { refreshes++; return reply(null, 503); }
      return reply('valid');
    });
    api.onSessionExpired(expired); await api.login('seller', 'password');
    await vi.advanceTimersByTimeAsync(15001);
    await expect(api.ensureFreshSession()).rejects.toMatchObject({ status: 503 });
    await expect(api.ensureFreshSession()).rejects.toMatchObject({ status: 503 });
    expect(refreshes).toBe(1); expect(expired).not.toHaveBeenCalled();
    await expect(api.get('/still-valid')).resolves.toBe('valid');
    await vi.advanceTimersByTimeAsync(30001);
    await expect(api.ensureFreshSession()).rejects.toMatchObject({ status: 503 }); expect(refreshes).toBe(2);
  });

  it('cannot revive a cleared session when an in-flight refresh completes', async () => {
    const refresh = deferred<Response>(); let started = false;
    const api = new SellerApi('http://localhost/api', async url => {
      if (url.endsWith('/auth/login')) return reply(session('initial', 'owner', new Date(Date.now() - 1000).toISOString()));
      started = true; return refresh.promise;
    });
    await api.login('seller', 'password');
    const pending = api.ensureFreshSession();
    await vi.waitFor(() => expect(started).toBe(true));
    api.clear(); refresh.resolve(reply(session('late')));
    await expect(pending).rejects.toThrow('Phiên');
    await api.ensureFreshSession();
  });

  it('rejects a refresh which changes account identity', async () => {
    const expired = vi.fn();
    const api = new SellerApi('http://localhost/api', async url => url.endsWith('/auth/login') ? reply(session('initial', 'owner', new Date(Date.now() - 1000).toISOString())) : reply(session('other-token', 'other')));
    api.onSessionExpired(expired); await api.login('seller', 'password');
    await expect(api.ensureFreshSession()).rejects.toThrow('Tài khoản'); expect(expired).toHaveBeenCalledTimes(1);
  });

  it('sends and rotates native refresh credentials in memory', async () => {
    const api = new SellerApi('http://localhost/api', async (url, init) => {
      expect(new Headers(init?.headers).get('X-Client-Platform')).toBe('native');
      if (url.endsWith('/auth/login')) return reply(session('initial', 'owner', new Date(Date.now() - 1000).toISOString()));
      expect(JSON.parse(String(init?.body))).toEqual({ refreshToken: 'native-refresh' }); return reply(session('renewed'));
    }, true);
    await api.login('seller', 'password'); await api.ensureFreshSession();
  });

  it('allows no-cookie startup to resolve to the login screen', async () => {
    const api = new SellerApi('http://localhost/api', async () => reply(null));
    await expect(api.restoreSession()).resolves.toBeNull();
  });

  it('does not immediately renew a freshly issued one-minute token for every request', async () => {
    vi.useFakeTimers(); let refreshes = 0;
    const api = new SellerApi('http://localhost/api', async url => {
      if (url.endsWith('/auth/login') || url.endsWith('/auth/refresh')) {
        if (url.endsWith('/auth/refresh')) refreshes++;
        return reply(session('short-' + refreshes, 'owner', new Date(Date.now() + 60000).toISOString()));
      }
      return reply('ok');
    });
    await api.login('seller', 'password');
    await Promise.all([api.get('/one'), api.get('/two')]); expect(refreshes).toBe(0);
    await vi.advanceTimersByTimeAsync(30001); await api.ensureFreshSession(); expect(refreshes).toBe(1);
    await Promise.all([api.get('/one'), api.get('/two')]); expect(refreshes).toBe(1);
  });

  it('retries a cookie rotation conflict once without signing out', async () => {
    vi.useFakeTimers(); let refreshes = 0;
    const api = new SellerApi('http://localhost/api', async url => {
      if (url.endsWith('/auth/login')) return reply(session('initial', 'owner', new Date(Date.now() - 1000).toISOString()));
      refreshes++; return refreshes === 1 ? reply(null, 409) : reply(session('renewed'));
    });
    await api.login('seller', 'password'); const pending = api.ensureFreshSession();
    await vi.advanceTimersByTimeAsync(250); await pending; expect(refreshes).toBe(2);
  });

  it('does not refresh forbidden requests or retry failed business updates', async () => {
    const paths: string[] = []; const expired = vi.fn();
    const api = new SellerApi('http://localhost/api', async url => {
      paths.push(url);
      if (url.endsWith('/auth/login')) return reply(session());
      return reply(null, url.endsWith('/forbidden') ? 403 : 503);
    });
    api.onSessionExpired(expired); await api.login('seller', 'password');
    await expect(api.get('/forbidden')).rejects.toMatchObject({ status: 403 });
    await expect(api.put('/update', { name: 'Shop' })).rejects.toMatchObject({ status: 503 });
    expect(paths).toHaveLength(3); expect(expired).not.toHaveBeenCalled();
  });

  it('does not refresh wrong-password responses', async () => {
    let calls = 0;
    const api = new SellerApi('http://localhost/api', async () => { calls++; return new Response(null, { status: 401 }); });
    await expect(api.login('seller', 'wrong')).rejects.toMatchObject({ status: 401 }); expect(calls).toBe(1);
  });

  it('serializes a new login after an old refresh and never accepts the old account', async () => {
    const refresh = deferred<Response>(); let refreshStarted = false; let logins = 0;
    const api = new SellerApi('http://localhost/api', async (url, init) => {
      if (url.endsWith('/auth/login')) { logins++; return reply(logins === 1 ? session('old', 'owner', new Date(Date.now() - 1000).toISOString()) : session('new', 'other')); }
      if (url.endsWith('/auth/refresh')) { refreshStarted = true; return refresh.promise; }
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer new'); return reply('new account data');
    });
    await api.login('first', 'password'); const renewing = api.ensureFreshSession();
    await vi.waitFor(() => expect(refreshStarted).toBe(true));
    const login = api.login('other', 'password'); expect(logins).toBe(1);
    const oldResult = expect(renewing).rejects.toThrow('Phiên');
    refresh.resolve(reply(session('late', 'owner'))); await oldResult;
    await expect(login).resolves.toMatchObject({ id: 'other' });
    await expect(api.get('/account-data')).resolves.toBe('new account data');
  });

  it.each([null, {}, { accessToken: 'x', user: { id: 'owner', fullName: 'Seller' }, expiresAt: 'bad date' }])('invalid refreshed credentials expire the session: %j', async data => {
    const expired = vi.fn();
    const api = new SellerApi('http://localhost/api', async url => url.endsWith('/auth/login') ? reply(session('initial', 'owner', new Date(Date.now() - 1000).toISOString())) : reply(data));
    api.onSessionExpired(expired); await api.login('seller', 'password');
    await expect(api.ensureFreshSession()).rejects.toMatchObject({ status: 401 }); expect(expired).toHaveBeenCalledTimes(1);
  });
});
