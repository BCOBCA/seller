import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import OrderDetailScreen from '../src/screens/OrderDetailScreen';

const state = vi.hoisted(() => ({ result: {} as Record<string, unknown>, load: vi.fn(), retry: vi.fn(), advance: vi.fn(), canUpdateOrders: true, press: undefined as undefined | (() => Promise<void>) }));
function Container({ children }: { children?: React.ReactNode }) { return <div>{children}</div>; }
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, ActivityIndicator: () => null, Text: Container, View: Container, StyleSheet: { create: (styles: unknown) => styles } }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ id: ['order-id'] }), useRouter: () => ({ push: vi.fn() }) }));
vi.mock('../src/features/use-shop-finance', () => ({ useShopFinance: () => ({}) }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ shop: { id: 'selected-store' }, canWrite: false, canUpdateOrders: state.canUpdateOrders, advanceOrder: state.advance, orders: [{ id: 'order-id', note: 'Stale cached note' }] }) }));
vi.mock('../src/features/use-order-detail', () => ({ useOrderDetail: (...args: unknown[]) => { state.load(...args); return { ...state.result, retry: state.retry }; } }));
vi.mock('../src/components/ui', () => ({ Page: ({ children, headerAction }: { children?: React.ReactNode; headerAction?: React.ReactNode }) => <div><header>{headerAction}</header>{children}</div>, Card: Container, Button: ({ title, onPress }: { title: string; onPress: () => Promise<void> }) => { state.press = onPress; return <button>{title}</button>; } }));
vi.mock('../src/components/orders/OrderDetailView', () => ({ OrderDetailView: ({ order }: { order: { note: string } }) => <div>{order.note}</div> }));
vi.mock('../src/components/orders/OrderPrintButton', () => ({ OrderPrintButton: () => <button>In phiếu đơn hàng</button> }));

beforeEach(() => { state.load.mockClear(); state.result = {}; state.canUpdateOrders = true; state.advance.mockReset(); state.retry.mockClear(); state.press = undefined; });
it('uses the selected store and route ID to load fresh detail instead of list cache', () => {
  state.result = { order: { id: 'order-id', code: 'BCA01', note: 'Fresh full customer note' } };
  const html = renderToStaticMarkup(<OrderDetailScreen />);
  expect(state.load).toHaveBeenCalledWith('selected-store', 'order-id');
  expect(html).toContain('Fresh full customer note');
  expect(html).not.toContain('Stale cached note');
});
it('shows loading and failed detail states without presenting cached data as complete', () => {
  state.result = { loading: true };
  expect(renderToStaticMarkup(<OrderDetailScreen />)).toContain('Đang tải chi tiết đơn hàng');
  state.result = { status: 404, error: 'Đơn không thuộc cửa hàng' };
  const html = renderToStaticMarkup(<OrderDetailScreen />);
  expect(html).toContain('Không tìm thấy đơn hàng');
  expect(html).toContain('Đơn không thuộc cửa hàng');
  expect(html).toContain('Thử lại');
  expect(html).not.toContain('Stale cached note');
});

it.each([['pending', 'Xác nhận đơn hàng']])('puts the %s action in the page header', (status, title) => {
  state.result = { order: { id: 'order-id', status, note: 'Details' } };
  const html = renderToStaticMarkup(<OrderDetailScreen />);
  expect(html).toContain(`<button>${title}</button>`);
  expect(html).toContain('In phiếu đơn hàng');
});
it.each(['ready_to_ship', 'shipping', 'completed', 'cancelled', 'refunded'])('hides transitions for %s', status => {
  state.result = { order: { id: 'order-id', status, note: 'Details' } };
  const html = renderToStaticMarkup(<OrderDetailScreen />);
  expect(html).not.toContain('Xác nhận đơn hàng');
  expect(html).toContain('In phiếu đơn hàng');
});
it('hides transitions without order update permission', () => {
  state.canUpdateOrders = false;
  state.result = { order: { id: 'order-id', status: 'pending', note: 'Details' } };
  expect(renderToStaticMarkup(<OrderDetailScreen />)).not.toContain('Xác nhận đơn hàng');
});
it('submits the next status and reloads detail only after success', async () => {
  state.result = { order: { id: 'order-id', status: 'pending', note: 'Details' } };
  renderToStaticMarkup(<OrderDetailScreen />);
  await state.press!();
  expect(state.advance).toHaveBeenCalledWith('order-id', 'ready_to_ship');
  expect(state.retry).toHaveBeenCalledOnce();
});
it('does not reload detail after a failed update', async () => {
  state.advance.mockRejectedValue(new Error('Tr?ng th?i ?? ??i'));
  state.result = { order: { id: 'order-id', status: 'pending', note: 'Details' } };
  renderToStaticMarkup(<OrderDetailScreen />);
  await state.press!();
  expect(state.retry).not.toHaveBeenCalled();
});
it('ignores a second submission while the first request is pending', async () => {
  let finish!: () => void;
  state.advance.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
  state.result = { order: { id: 'order-id', status: 'pending', note: 'Details' } };
  renderToStaticMarkup(<OrderDetailScreen />);
  const first = state.press!();
  await state.press!();
  expect(state.advance).toHaveBeenCalledOnce();
  finish();
  await first;
});

it('offers cancellation for unpaid or paid pending orders and hides ineligible states', () => {
  for (const paymentStatus of ['UNPAID', 'PAID']) {
    state.result = { order: { id: 'order-id', status: 'pending', paymentStatus } };
    expect(renderToStaticMarkup(<OrderDetailScreen />)).toContain('Hủy đơn hàng');
  }
  for (const [status, paymentStatus] of [['ready_to_ship', 'UNPAID'], ['shipping', 'PAID'], ['pending', 'REFUNDED'], ['pending', 'PARTIALLY_REFUNDED']]) {
    state.result = { order: { id: 'order-id', status, paymentStatus } };
    expect(renderToStaticMarkup(<OrderDetailScreen />)).not.toContain('Hủy đơn hàng');
  }
});
