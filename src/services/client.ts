import type { SellerProductCreateInput } from '../features/product-create';

export class ApiError extends Error {
  constructor(message: string, public readonly status = 0, public readonly retryAfterMs?: number) { super(message); }
}
export type SessionUser = { id: string; fullName: string };
export type ApiPage<T> = { items: T[]; total: number; page: number; pageSize: number };
type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
const publicAuthPaths = new Set(['/auth/login', '/auth/register-seller', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/verify-email', '/auth/session', '/auth/refresh', '/auth/logout', '/auth/password-reset/verify-code', '/auth/password-reset/complete']);

export class SellerApi {
  private token: string | null = null;
  private nativeRefreshToken: string | null = null;
  private generation = 0;
  private user: SessionUser | null = null;
  private expiresAt = 0;
  private refreshAt = 0;
  private refreshing: Promise<SessionUser> | null = null;
  private restoring: Promise<SessionUser | null> | null = null;
  private sessionQueue: Promise<unknown> = Promise.resolve();
  private refreshFailure: ApiError | null = null;
  private refreshRetryAt = 0;
  private expiredListeners = new Set<() => void>();
  private requests = new Set<AbortController>();
  private signedOut = false;

  constructor(private readonly baseUrl: string, private readonly fetcher: Fetcher = fetch, private readonly native = false) {}

  clear() {
    this.generation++; this.token = null; this.nativeRefreshToken = null; this.user = null; this.expiresAt = 0; this.refreshAt = 0;
    this.refreshing = null; this.restoring = null; this.refreshFailure = null; this.refreshRetryAt = 0;
    this.requests.forEach(controller => controller.abort()); this.requests.clear();
  }

  private isSignedOut() {
    if (this.signedOut) return true;
    try { return !this.native && typeof window !== 'undefined' && window.localStorage?.getItem('bcobca-seller-signed-out') === '1'; }
    catch { return false; }
  }

  private rememberSignedOut(value: boolean) {
    this.signedOut = value;
    if (this.native || typeof window === 'undefined') return;
    try {
      if (value) window.localStorage?.setItem('bcobca-seller-signed-out', '1');
      else window.localStorage?.removeItem('bcobca-seller-signed-out');
    } catch { /* In-memory cleanup still works when browser storage is unavailable. */ }
  }

  onSessionExpired(listener: () => void) {
    this.expiredListeners.add(listener);
    return () => { this.expiredListeners.delete(listener); };
  }

  private expire() { this.clear(); this.expiredListeners.forEach(listener => listener()); }
  private assertGeneration(generation: number) {
    if (generation !== this.generation) throw new ApiError('Phiên đăng nhập đã thay đổi.');
  }

  private withSessionLock<T>(operation: () => Promise<T>): Promise<T> {
    // Serialize cookie rotation across tabs on the same browser origin.
    const run = () => !this.native && typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request('bcobca-session', operation) : operation();
    const pending = this.sessionQueue.then(run, run);
    this.sessionQueue = pending.then(() => undefined, () => undefined);
    return pending;
  }

  private acceptSession(data: unknown): SessionUser {
    const result = data as Record<string, unknown> | null;
    const user = result?.user as Record<string, unknown> | undefined;
    const expiresAt = typeof result?.expiresAt === 'string' ? Date.parse(result.expiresAt) : 0;
    if (!result || typeof result.accessToken !== 'string' || !result.accessToken.trim() || !user || typeof user.id !== 'string' || !user.id || typeof user.fullName !== 'string'
      || (result.expiresAt !== undefined && (typeof result.expiresAt !== 'string' || !Number.isFinite(expiresAt)))
      || (this.native && (typeof result.refreshToken !== 'string' || !result.refreshToken))) {
      throw new ApiError('Phản hồi phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.', 401);
    }
    if (this.user && this.user.id !== user.id) throw new ApiError('Tài khoản đã thay đổi ở phiên khác. Vui lòng đăng nhập lại.', 401);
    this.token = result.accessToken; this.expiresAt = expiresAt;
    // Short-lived tokens should not be renewed immediately after every login.
    this.refreshAt = expiresAt ? expiresAt - Math.min(60000, Math.max(0, expiresAt - Date.now()) / 2) : 0;
    this.nativeRefreshToken = this.native ? result.refreshToken as string : null;
    this.user = { id: user.id, fullName: user.fullName };
    this.refreshFailure = null; this.refreshRetryAt = 0;
    return this.user;
  }

  private async postSession(path: string, generation: number): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      this.assertGeneration(generation);
      try { return await this.send(path, 'POST', { refreshToken: this.nativeRefreshToken }); }
      catch (error) {
        if (attempt !== 0 || !(error instanceof ApiError) || error.status !== 409) throw error;
        // A tab without Web Locks may just have rotated the cookie.
        await new Promise(resolve => setTimeout(resolve, 250));
      }
    }
  }

  private renew(): Promise<SessionUser> {
    if (this.refreshing) return this.refreshing;
    if (this.refreshFailure && Date.now() < this.refreshRetryAt) return Promise.reject(this.refreshFailure);
    const generation = this.generation;
    const pending = this.withSessionLock(async () => {
      this.assertGeneration(generation);
      try {
        const data = await this.postSession('/auth/refresh', generation);
        this.assertGeneration(generation);
        return this.acceptSession(data);
      } catch (error) {
        if (generation === this.generation && error instanceof ApiError) {
          if (error.status === 401 || error.status === 403) this.expire();
          else { this.refreshFailure = error; this.refreshRetryAt = Date.now() + (error.retryAfterMs ?? 30000); }
        }
        throw error;
      }
    });
    const tracked = pending.finally(() => { if (this.refreshing === tracked) this.refreshing = null; });
    this.refreshing = tracked;
    return tracked;
  }

  async ensureFreshSession(): Promise<void> {
    if (!this.user || !this.token) return;
    if (this.refreshing) { await this.refreshing; return; }
    if (this.refreshAt && Date.now() >= this.refreshAt) await this.renew();
  }

  restoreSession(): Promise<SessionUser | null> {
    if (this.isSignedOut()) return Promise.resolve(null);
    if (this.user) return Promise.resolve(this.user);
    if (this.restoring) return this.restoring;
    const generation = this.generation;
    const pending = this.withSessionLock(async () => {
      this.assertGeneration(generation);
      try {
        const data = await this.postSession('/auth/session', generation);
        this.assertGeneration(generation);
        if (data === null) { this.clear(); return null; }
        return this.acceptSession(data);
      } catch (error) {
        if (generation === this.generation && error instanceof ApiError && (error.status === 401 || error.status === 403)) { this.expire(); return null; }
        throw error;
      }
    });
    const tracked = pending.finally(() => { if (this.restoring === tracked) this.restoring = null; });
    this.restoring = tracked;
    return tracked;
  }

  private async request(path: string, method: string, body?: unknown, idempotencyKey?: string): Promise<unknown> {
    if (publicAuthPaths.has(path.split('?')[0])) return this.send(path, method, body, idempotencyKey);
    const generation = this.generation;
    try { await this.ensureFreshSession(); }
    catch (error) {
      this.assertGeneration(generation);
      // A temporary proactive-renewal failure need not block a still-valid token.
      if (!this.token || this.expiresAt <= Date.now()) throw error;
    }
    this.assertGeneration(generation);
    const token = this.token;
    try { return await this.send(path, method, body, idempotencyKey); }
    catch (error) {
      this.assertGeneration(generation);
      if (!(error instanceof ApiError) || error.status !== 401 || !this.user) throw error;
      // A slower request may fail after a parallel request already renewed.
      if (token === this.token) await this.renew();
      this.assertGeneration(generation);
      try { return await this.send(path, method, body, idempotencyKey); }
      catch (retryError) {
        if (generation === this.generation && retryError instanceof ApiError && retryError.status === 401) this.expire();
        throw retryError;
      }
    }
  }

  private async send(path: string, method: string, body?: unknown, idempotencyKey?: string): Promise<unknown> {
    const generation = this.generation;
    const controller = new AbortController();
    this.requests.add(controller);
    const verificationUpload = method === 'POST' && /^\/seller\/stores\/[^/]+\/verifications$/.test(path);
    const chatUpload = method === 'POST' && (/^\/chat\/conversations\/[^/]+\/uploads$/.test(path) || path === '/after-sales/attachments');
    const timer = setTimeout(() => controller.abort(), verificationUpload || chatUpload ? 120000 : 15000);
    try {
      const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
      if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
      const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
      if (multipart) delete headers['Content-Type'];
      if (this.token) headers.Authorization = `Bearer ${this.token}`;
      if (this.native) headers['X-Client-Platform'] = 'native';
      const fetcher = this.fetcher;
      const response = await fetcher(`${this.baseUrl.replace(/\/$/, '')}${path}`, {
        method, headers, credentials: 'include', signal: controller.signal,
        ...(body === undefined ? {} : { body: multipart ? body : JSON.stringify(body) }),
      });
      if (generation !== this.generation) throw new ApiError('Phiên đăng nhập đã thay đổi.');
      if (response.status === 401) throw new ApiError('Phiên đã hết hạn. Vui lòng đăng nhập lại.', 401);
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new ApiError('API không trả JSON. Kiểm tra địa chỉ BE và cổng 5000.', response.status);
      }
      const payload = await response.json();
      if (generation !== this.generation) throw new ApiError('Phiên đăng nhập đã thay đổi.');
      if (!response.ok || payload?.success !== true) {
        const retryAfter = response.headers.get('retry-after');
        const delay = retryAfter ? Number.isFinite(Number(retryAfter)) ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now() : 30000;
        throw new ApiError(response.status >= 500 ? 'Máy chủ gặp lỗi. Vui lòng thử lại.' : typeof payload?.message === 'string' ? payload.message : 'Không thể tải dữ liệu.', response.status, Number.isFinite(delay) ? Math.min(300000, Math.max(1000, delay)) : 30000);
      }
      return payload.data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Không kết nối được BE. Kiểm tra máy chủ cổng 5000 và kết nối mạng.');
    } finally { clearTimeout(timer); this.requests.delete(controller); }
  }

  get(path: string) { return this.request(path, 'GET'); }
  post(path: string, input: unknown, idempotencyKey?: string) { return this.request(path, 'POST', input, idempotencyKey); }
  put(path: string, input: unknown) { return this.request(path, 'PUT', input); }

  submitVerification(storeId: string, form: FormData) {
    return this.request(`/seller/stores/${encodeURIComponent(storeId)}/verifications`, 'POST', form);
  }

  createProduct(storeId: string, input: SellerProductCreateInput) {
    return this.request(`/seller/stores/${encodeURIComponent(storeId)}/products`, 'POST', input);
  }

  async uploadStoreImage(file: File): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) throw new ApiError('Chọn ảnh JPEG, PNG hoặc WebP, tối đa 5 MB.');
    const form = new FormData(); form.append('file', file);
    const data = await this.request('/auth/profile-images', 'POST', form) as { url?: unknown } | null;
    if (!data || typeof data.url !== 'string' || !/^https:\/\//i.test(data.url)) throw new ApiError('Máy chủ chưa trả về ảnh hợp lệ.');
    return data.url;
  }

  async register(input: { fullName: string; email: string; phone: string; password: string }): Promise<void> {
    await this.request('/auth/register-seller', 'POST', input);
  }

  async onboard(): Promise<void> {
    await this.request('/seller/onboard', 'POST');
  }

  async forgotPassword(email: string): Promise<void> {
    try { await this.request('/auth/forgot-password', 'POST', { email: email.trim() }); }
    catch (error) {
      if (error instanceof ApiError && error.status === 503) {
        throw new ApiError('Chưa thể gửi email khôi phục mật khẩu. Vui lòng liên hệ hỗ trợ.', 503);
      }
      throw error;
    }
  }

  async login(identifier: string, password: string): Promise<SessionUser> {
    this.clear();
    const generation = this.generation;
    return this.withSessionLock(async () => {
      this.assertGeneration(generation);
      const data = await this.send('/auth/login', 'POST', { identifier: identifier.trim(), password, deviceName: 'BCOBCA Seller' });
      this.assertGeneration(generation);
      const user = this.acceptSession(data);
      this.rememberSignedOut(false);
      return user;
    });
  }

  async googleLogin(idToken: string, password?: string): Promise<SessionUser | null> {
    this.clear();
    const generation = this.generation;
    return this.withSessionLock(async () => {
      this.assertGeneration(generation);
      const data = await this.send('/auth/google', 'POST', { idToken, password, application: 'seller', deviceName: 'BCOBCA Seller', registrationPlatform: this.native ? 'native' : 'web' });
      this.assertGeneration(generation);
      if (data && typeof data === 'object' && 'requiresPassword' in data && data.requiresPassword === true) return null;
      const user = this.acceptSession(data);
      this.rememberSignedOut(false);
      return user;
    });
  }

  async logout(): Promise<void> {
    const refreshToken = this.nativeRefreshToken;
    this.rememberSignedOut(true);
    this.clear();
    // Local state is cleared immediately even if the logout request fails.
    await this.withSessionLock(() => this.send('/auth/logout', 'POST', { refreshToken }));
  }
}

export async function readAllPages<T>(load: (page: number) => Promise<ApiPage<T>>): Promise<T[]> {
  const items: T[] = [];
  let total: number | undefined;
  for (let page = 1; page <= 100; page++) {
    const result = await load(page);
    if (!Array.isArray(result.items) || !Number.isInteger(result.total) || result.total < 0 ||
      result.page !== page || !Number.isInteger(result.pageSize) || result.pageSize < 1 ||
      (total !== undefined && result.total !== total)) throw new ApiError('Dữ liệu phân trang đã thay đổi. Vui lòng tải lại.');
    total = result.total;
    items.push(...result.items);
    if (items.length === total) return items;
    if (items.length > total || result.items.length === 0) throw new ApiError('Phản hồi phân trang không đầy đủ. Vui lòng tải lại.');
  }
  throw new ApiError('Danh sách quá lớn để tải cùng lúc. Vui lòng liên hệ hỗ trợ để bật phân trang mở rộng.');
}
