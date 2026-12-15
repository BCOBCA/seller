import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Order, OrderStatus, Product, Shop } from './model';
import { api } from '../services/api';
import { ApiError, readAllPages } from '../services/client';
import type { SessionUser } from '../services/client';
import { mapOrder, mapPage, mapProduct, mapStores, mapSummary } from '../services/mappers';
import type { SellerShop, Summary } from '../services/mappers';
import { maintainSellerSession } from '../services/session-maintenance';
import { updateOrderStatus } from './order-status-update';
import { notificationsChanged, onNotificationsChanged } from './notification-events';
import { useUnreadNotifications } from './use-unread-notifications';
import { mapSellerNotification } from './notifications';

type State = {
  phase: 'signed_out' | 'restoring' | 'loading' | 'ready' | 'empty' | 'error';
  user: SessionUser | null; stores: SellerShop[]; shop: SellerShop;
  orders: Order[]; products: Product[]; summary: Summary; error: string;
};
const emptyShop: SellerShop = { id: '', name: '', phone: '', address: '' };
const emptySummary: Summary = { revenue: 0, totalOrders: 0, pending: 0, ready: 0, shipping: 0, lowStock: 0 };
const initial: State = { phase: 'signed_out', user: null, stores: [], shop: emptyShop, orders: [], products: [], summary: emptySummary, error: '' };
type SellerStore = State & {
  hasUnreadNotifications: boolean;
  canWrite: boolean;
  canUpdateOrders: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  googleLogin: (idToken: string, password?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  onboard: () => Promise<void>;
  selectStore: (id: string) => Promise<void>;
  updateShopInfo: (shop: SellerShop) => void;
  addCreatedProduct: (storeId: string, product: Product) => void;
  advanceOrder: (id: string, status: OrderStatus, reason?: string) => Promise<void>;
  saveProduct: (product: Product) => void;
  toggleProduct: (id: string) => void;
  saveShop: (shop: Shop) => void;
};
const StoreContext = createContext<SellerStore | null>(null);
const readOnly = () => { throw new Error('API cập nhật seller chưa được tích hợp.'); };

export function SellerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ ...initial, phase: 'restoring' });
  const generation = useRef(0);
  const selectedStoreId = useRef('');
  const accountId = state.user?.id;
  const hasUnreadNotifications = useUnreadNotifications(accountId);
  useEffect(() => onNotificationsChanged(() => {
    const storeId = selectedStoreId.current, run = generation.current;
    if (!storeId) return;
    const prefix = `/seller/stores/${encodeURIComponent(storeId)}`;
    void Promise.all([
      api.get(`${prefix}/summary`).then(mapSummary),
      readAllPages(page => api.get(`${prefix}/orders?page=${page}&pageSize=100`).then(data => mapPage(data, mapOrder))),
    ]).then(([summary, orders]) => {
      if (generation.current === run) setState(current => current.shop.id === storeId ? { ...current, summary, orders } : current);
    }).catch(() => {});
  }), []);
  useEffect(() => {
    if (!accountId) return;
    let active = true, head: string | null = null, signature = '', initialized = false, failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      let delay = 500;
      try {
        const response = await api.get(`/notifications/live${head ? `?after=${encodeURIComponent(head)}` : ''}`) as { head: string | null; items: unknown[] };
        if (!active) return;
        if (!response || !(response.head === null || typeof response.head === 'string') || !Array.isArray(response.items)) throw new Error('Invalid notification response');
        const nextSignature = JSON.stringify(response.items.map(mapSellerNotification).map(item => [item.id, item.readAt]));
        if (!initialized || signature !== nextSignature) notificationsChanged();
        signature = nextSignature;
        initialized = true; head = response.head; failures = 0;
        if (!head) delay = 2000;
      } catch { delay = Math.min(30000, 1000 * 2 ** Math.min(failures++, 5)); }
      if (active) timer = setTimeout(() => { void poll(); }, delay);
    };
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [accountId]);
  const onboarding = useRef(false);
  const load = useCallback(async (user: SessionUser, selectedId?: string) => {
    const run = ++generation.current;
    setState({ ...initial, user, phase: 'loading' });
    try {
      const stores = mapStores(await api.get('/seller/stores'));
      if (run !== generation.current) return;
      const shop = stores.find(item => item.id === selectedId) ?? stores[0];
      if (!shop) { setState({ ...initial, user, stores, phase: 'empty' }); return; }
      selectedStoreId.current = shop.id;
      const prefix = `/seller/stores/${encodeURIComponent(shop.id)}`;
      const [summary, products, orders] = await Promise.all([
        api.get(`${prefix}/summary`).then(mapSummary),
        readAllPages(page => api.get(`${prefix}/products?page=${page}&pageSize=100`).then(data => mapPage(data, mapProduct))),
        readAllPages(page => api.get(`${prefix}/orders?page=${page}&pageSize=100`).then(data => mapPage(data, mapOrder))),
      ]);
      if (run !== generation.current) return;
      setState({ phase: 'ready', user, stores, shop, summary, products, orders, error: '' });
    } catch (error) {
      if (run !== generation.current) return;
      if (error instanceof ApiError && error.status === 401) {
        api.clear(); setState({ ...initial, error: 'Phiên đã hết hạn. Vui lòng đăng nhập lại.' });
      } else setState({ ...initial, user, phase: 'error', error: error instanceof Error ? error.message : 'Không tải được dữ liệu.' });
    }
  }, []);
  const restore = useCallback(() => {
    const run = ++generation.current;
    return api.restoreSession().then(async user => {
      if (run !== generation.current) return;
      if (user) await load(user);
      else setState(initial);
    }).catch(error => {
      if (run === generation.current) setState({ ...initial, phase: 'error', error: error instanceof Error ? error.message : 'Không khôi phục được phiên đăng nhập. Vui lòng thử lại.' });
    });
  }, [load]);
  useEffect(() => {
    const invalidate = () => { generation.current++; };
    const unsubscribe = api.onSessionExpired(() => {
      generation.current++; selectedStoreId.current = ''; onboarding.current = false;
      setState({ ...initial, error: 'Phiên đã hết hạn. Vui lòng đăng nhập lại.' });
    });
    void restore();
    const stopMaintenance = maintainSellerSession(() => api.ensureFreshSession());
    return () => { invalidate(); unsubscribe(); stopMaintenance(); };
  }, [restore]);
  const login = async (identifier: string, password: string) => {
    const attempt = ++generation.current;
    const user = await api.login(identifier, password);
    if (attempt === generation.current) await load(user);
  };
  const googleLogin = async (idToken: string, password?: string) => {
    const attempt = ++generation.current;
    const user = await api.googleLogin(idToken, password);
    if (!user) return false;
    if (attempt === generation.current) await load(user);
    return true;
  };
  const logout = async () => {
    const run = ++generation.current;
    selectedStoreId.current = '';
    onboarding.current = false;
    setState(initial);
    try { await api.logout(); }
    catch { if (run === generation.current) setState({ ...initial, error: 'Đã xóa phiên trong app nhưng chưa thu hồi được phiên trên máy chủ. Kiểm tra kết nối BE.' }); }
  };
  const reload = async () => { if (state.user) await load(state.user, selectedStoreId.current); else { setState({ ...initial, phase: 'restoring' }); await restore(); } };
  const onboard = async () => {
    if (!state.user || state.phase !== 'empty' || onboarding.current) return;
    onboarding.current = true;
    const user = state.user;
    const run = ++generation.current;
    setState({ ...initial, user, phase: 'loading' });
    try {
      await api.onboard();
      if (run === generation.current) await load(user);
    } catch (error) {
      if (run === generation.current) setState({ ...initial, user, phase: 'empty', error: error instanceof Error ? error.message : 'Không thể tạo cửa hàng. Vui lòng thử lại.' });
    } finally { onboarding.current = false; }
  };
  const selectStore = async (id: string) => {
    if (state.user && state.stores.some(shop => shop.id === id)) await load(state.user, id);
  };
  const updateShopInfo = (shop: SellerShop) => setState(current => current.shop.id !== shop.id ? current : {
    ...current, shop, stores: current.stores.map(item => item.id === shop.id ? shop : item),
  });
  const addCreatedProduct = (storeId: string, product: Product) => setState(current => {
    if (current.phase !== 'ready' || current.shop.id !== storeId) return current;
    const previous = current.products.find(item => item.id === product.id);
    const low = (item?: Product) => item?.active && item.stock <= 5 ? 1 : 0;
    return { ...current, products: [...current.products.filter(item => item.id !== product.id), product].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
      summary: { ...current.summary, lowStock: current.summary.lowStock + low(product) - low(previous) } };
  });
  const advanceOrder = async (id: string, status: OrderStatus, reason?: string) => {
    if (state.phase !== 'ready' || !state.user || !state.shop.id) throw new Error('Vui lòng chọn cửa hàng trước khi cập nhật.');
    const storeId = state.shop.id;
    const run = generation.current;
    const updated = mapOrder(await updateOrderStatus(api, storeId, id, status, reason));
    if (updated.id !== id) throw new Error('Đơn hàng trả về không khớp yêu cầu.');
    if (generation.current !== run) return;
    setState(current => {
      if (current.shop.id !== storeId) return current;
      const previous = current.orders.find(order => order.id === id);
      const count = (value: OrderStatus) => Number(updated.status === value) - Number(previous?.status === value);
      return { ...current, orders: current.orders.map(order => order.id === id ? updated : order),
        summary: previous ? { ...current.summary, pending: current.summary.pending + count('pending'), ready: current.summary.ready + count('ready_to_ship'), shipping: current.summary.shipping + count('shipping') } : current.summary };
    });
  };
  return <StoreContext.Provider value={{ ...state, hasUnreadNotifications, canWrite: false, canUpdateOrders: state.phase === 'ready' && !!state.user && !!state.shop.id,
    login, googleLogin, logout, reload, onboard, selectStore, updateShopInfo, addCreatedProduct,
    advanceOrder, saveProduct: readOnly, toggleProduct: readOnly, saveShop: readOnly }}>{children}</StoreContext.Provider>;
}

export function useSeller() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('SellerProvider is required.');
  return store;
}
