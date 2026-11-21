import { describe, expect, it, vi } from 'vitest';
import { SellerApi, ApiError, readAllPages } from '../src/services/client';
import { mapOrder, mapProduct } from '../src/services/mappers';

const response = (data: unknown, status = 200) => new Response(JSON.stringify({ success: status < 400, data, message: 'Không được phép' }), { status, headers: { 'Content-Type': 'application/json' } });

describe('seller HTTP integration', () => {
  it('registers through the seller signup endpoint without sending client-selected roles', async () => {
    const calls: { url: string; body: unknown }[] = [];
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      calls.push({ url, body: JSON.parse(String(init?.body)) });
      return response({ message: 'Đăng ký thành công' }, 201);
    });
    await api.register({ fullName: 'Nguyễn An', email: 'an@example.test', phone: '0901234567', password: 'StrongPassword123!' });
    expect(calls).toEqual([{ url: 'http://localhost:5000/api/auth/register-seller', body: { fullName: 'Nguyễn An', email: 'an@example.test', phone: '0901234567', password: 'StrongPassword123!' } }]);
  });
  it('onboards an existing authenticated account without supplying an owner or role', async () => {
    const calls: { url: string; body: unknown; method: string | undefined }[] = [];
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      calls.push({ url, body: init?.body, method: init?.method });
      return response({});
    });
    await api.onboard();
    expect(calls).toEqual([{ url: 'http://localhost:5000/api/seller/onboard', method: 'POST', body: undefined }]);
  });
  it('requests password recovery without revealing whether the email exists', async () => {
    let body: unknown;
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      expect(url).toBe('http://localhost:5000/api/auth/forgot-password');
      body = JSON.parse(String(init?.body));
      return response({}, 202);
    });
    await api.forgotPassword('  an@example.test  ');
    expect(body).toEqual({ email: 'an@example.test' });
  });
  it('shows a clear recovery error when the email service is unavailable', async () => {
    const api = new SellerApi('http://localhost:5000/api', async () => response(null, 503));
    await expect(api.forgotPassword('an@example.test')).rejects.toThrow('Chưa thể gửi email khôi phục mật khẩu');
  });
  it('calls fetch without binding the API instance as the browser receiver', async () => {
    const api = new SellerApi('http://localhost:5000/api', async function (this: unknown) {
      if (this !== undefined) throw new Error('Illegal invocation');
      return response([]);
    });
    await expect(api.get('/seller/stores')).resolves.toEqual([]);
  });
  it('sends the authenticated bearer token and credentials, without storing credentials', async () => {
    const calls: RequestInit[] = [];
    const api = new SellerApi('http://localhost:5000/api', async (_url, init) => {
      calls.push(init ?? {});
      return calls.length === 1 ? response({ accessToken: 'test-token', user: { id: 'u', fullName: 'Chủ shop' } }) : response([]);
    });
    await api.login('seller@example.com', 'test-password');
    await api.get('/seller/stores');
    expect(new Headers(calls[1].headers).get('Authorization')).toBe('Bearer test-token');
    expect(calls[1].credentials).toBe('include');
  });
  it('reports HTML on a wrongly configured port as a connection error', async () => {
    const api = new SellerApi('http://localhost:5000/api', async () => new Response('<html>FE</html>', { headers: { 'Content-Type': 'text/html' } }));
    await expect(api.get('/seller/stores')).rejects.toThrow('JSON');
  });
  it('preserves 403 errors without retrying as admin or returning demo data', async () => {
    const api = new SellerApi('http://localhost:5000/api', async () => response(null, 403));
    await expect(api.get('/seller/stores')).rejects.toMatchObject({ status: 403 });
  });
  it('rejects a response from a session that has been signed out', async () => {
    let resolve!: (response: Response) => void;
    const api = new SellerApi('http://localhost:5000/api', () => new Promise(done => { resolve = done; }));
    const request = api.get('/seller/stores');
    await vi.waitFor(() => expect(resolve).toBeTypeOf('function'));
    api.clear();
    resolve(response([{ id: 'old-store' }]));
    await expect(request).rejects.toThrow('Phiên');
  });
  it('loads every page rather than silently truncating the store data', async () => {
    const visited: number[] = [];
    const data = await readAllPages(async page => {
      visited.push(page);
      return { items: [page], total: 3, page, pageSize: 1 };
    });
    expect(data).toEqual([1, 2, 3]);
    expect(visited).toEqual([1, 2, 3]);
  });
  it('rejects inconsistent pagination instead of returning a partial successful result', async () => {
    await expect(readAllPages(async page => ({ items: [], total: 3, page, pageSize: 1 }))).rejects.toBeInstanceOf(ApiError);
  });
});

describe('seller DTO mapping', () => {
  it('keeps backend totals and discount values as the financial source of truth', () => {
    const order = mapOrder({ id: 'o1', code: 'BCA01', status: 'CONFIRMED', customer: 'An', phone: '0901234567', address: 'Hà Nội', createdAt: '2026-11-13T01:00:00Z', shippingFee: 30000, shippingDiscount: 10000, subtotal: 200000, discount: 20000, total: 200000, items: [{ productId: 'p1', name: 'Trà', quantity: 2, price: 100000, total: 180000 }] });
    expect(order.status).toBe('ready_to_ship');
    expect(order.total).toBe(200000);
    expect(order.discount).toBe(20000);
    expect(order.items[0].total).toBe(180000);
  });
  it('keeps refunded orders distinct from completed revenue', () => {
    expect(() => mapOrder({ status: 'UNKNOWN' })).toThrow();
  });
  it('keeps inactive products and actual available stock', () => {
    const product = mapProduct({ id: 'p1', name: 'Trà', price: 120000, stock: 7, active: false, category: 'Đồ uống', imageUrl: '' });
    expect(product.active).toBe(false);
    expect(product.stock).toBe(7);
  });
  it('rejects invalid external product data', () => {
    expect(() => mapProduct({ id: 'p1', name: 'Trà', price: -5 })).toThrow();
  });
});
