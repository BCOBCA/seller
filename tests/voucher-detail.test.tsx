import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import VoucherDetailScreen from '../src/screens/VoucherDetailScreen';
import type { VoucherDetail } from '../src/features/vouchers';

const state = vi.hoisted(() => ({ detail: undefined as VoucherDetail | undefined, loading: false, error: '', actions: {} as Record<string, () => unknown>, disabled: {} as Record<string, boolean>, push: vi.fn(), reload: vi.fn(), copy: vi.fn(), post: vi.fn() }));
vi.mock('react-native', () => {
  const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return { View: Container, Text: Container, ScrollView: Container, Modal: Container, Platform: { OS: 'web' }, ActivityIndicator: () => <span>Đang tải</span>, StyleSheet: { create: (value: unknown) => value }, useWindowDimensions: () => ({ width: 1280 }),
    Pressable: ({ children, accessibilityLabel, onPress, disabled }: { children?: React.ReactNode; accessibilityLabel: string; onPress: () => unknown; disabled?: boolean }) => { state.actions[accessibilityLabel] = onPress; state.disabled[accessibilityLabel] = !!disabled; return <button disabled={disabled}>{children}</button>; } };
});
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ id: 'v1' }), useRouter: () => ({ push: state.push }) }));
vi.mock('lucide-react-native', () => Object.fromEntries('ArrowRight CalendarDays Check CirclePercent Copy FileText Gift History Inbox Pencil ShoppingBag TicketPercent Truck Users Wallet X Ban ClipboardCopy'.split(' ').map(name => [name, () => null])));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ shop: { id: 'shop-a' }, user: { id: 'seller' }, products: [{ id: 'p1', name: 'Trà sen' }] }) }));
vi.mock('../src/features/use-vouchers', () => ({ useVoucherResource: () => ({ data: state.detail, loading: state.loading, error: state.error, reload: state.reload }) }));
vi.mock('../src/services/api', () => ({ api: { post: state.post } }));
vi.mock('../src/components/ui', () => ({ Page: ({ title, action, children }: { title: string; action: React.ReactNode; children: React.ReactNode }) => <main><h1>{title}</h1>{action}{children}</main>, Field: () => null, Button: ({ title, disabled, onPress }: { title: string; disabled?: boolean; onPress: () => unknown }) => { state.actions[title] = onPress; state.disabled[title] = !!disabled; return <button disabled={disabled}>{title}</button>; } }));

const detail: VoucherDetail = { voucher: { id: 'v1', storeId: 'shop-a', storeName: 'Shop A', code: 'SHOP50', name: '', description: 'Điều kiện riêng của shop', discountType: 'FIXED', discountValue: 50000, maxDiscount: null, minOrderAmount: 200000, usageLimit: 200, perUserLimit: 1, usedCount: 20, claimedCount: 40, startsAt: '2026-11-25T01:25:00Z', expiresAt: '2026-12-02T01:30:00Z', status: 'ACTIVE', productIds: [], canEdit: false, createdAt: '', updatedAt: '', disabledReason: null }, usages: { items: [], page: 1, totalPages: 1 }, actions: [{ action: 'CREATE_SELLER_VOUCHER', reason: null, createdAt: '2026-11-25T01:25:00Z' }] };
beforeEach(() => { vi.clearAllMocks(); state.detail = detail; state.loading = false; state.error = ''; state.actions = {}; state.disabled = {}; vi.stubGlobal('navigator', { clipboard: { writeText: state.copy } }); });
afterEach(() => vi.unstubAllGlobals());

it('renders the coupon dashboard with real metrics, terms, validity and timelines', () => {
  const html = renderToStaticMarkup(<VoucherDetailScreen />);
  for (const text of ['Chi tiết voucher', 'Giảm 50.000đ', 'Đã nhận', 'Đã sử dụng', 'Lượt dùng tối đa', 'Tỷ lệ sử dụng', '10%', 'Thông tin voucher', 'Thời gian hiệu lực', 'Lịch sử quản lý', 'Shop tạo voucher', 'Lịch sử sử dụng', 'Chưa có lượt sử dụng', detail.voucher.description]) expect(html).toContain(text);
});
it('uses the customer voucher appearance with a shop badge and no claim action', () => {
  const html = renderToStaticMarkup(<VoucherDetailScreen />);
  expect(html).toContain('Shop A'); expect(html).not.toContain('Nhận ngay');
  expect(html.indexOf('Shop A')).toBeLessThan(html.indexOf('Đã nhận'));
});
it('preserves duplicate navigation, edit eligibility and code copying', async () => {
  renderToStaticMarkup(<VoucherDetailScreen />);
  state.actions['Sao chép voucher'](); expect(state.push).toHaveBeenCalledWith('/voucher/new?copy=v1');
  expect(state.actions['Chỉnh sửa voucher']).toBeUndefined();
  await state.actions['Sao chép mã voucher'](); expect(state.copy).toHaveBeenCalledWith('SHOP50');
  expect(state.actions['Kết thúc sớm']).toBeTypeOf('function');
});
it('shows selected products and percentage cap for an editable upcoming voucher', () => {
  state.detail = { ...detail, voucher: { ...detail.voucher, discountType: 'PERCENT', discountValue: 12, maxDiscount: 30000, productIds: ['p1'], canEdit: true, status: 'UPCOMING' } };
  const html = renderToStaticMarkup(<VoucherDetailScreen />);
  for (const text of ['Giảm 12%', '30.000', 'Trà sen', 'Sắp diễn ra']) expect(html).toContain(text);
  state.actions['Chỉnh sửa voucher'](); expect(state.push).toHaveBeenCalledWith('/voucher/new?edit=v1');
});
it('handles unlimited allocation and ended vouchers without invalid percentages or end actions', () => {
  state.detail = { ...detail, voucher: { ...detail.voucher, usageLimit: null, status: 'DISABLED', disabledReason: 'Shop kết thúc ưu đãi' } };
  const html = renderToStaticMarkup(<VoucherDetailScreen />);
  expect(html).toContain('Không giới hạn'); expect(html).toContain('Shop kết thúc ưu đãi'); expect(html).not.toContain('NaN');
  expect(state.actions['Kết thúc sớm']).toBeUndefined();
});
it('renders usage records and pagination with first-page navigation disabled', () => {
  state.detail = { ...detail, usages: { page: 1, totalPages: 2, items: [{ id: 'usage', orderId: 'order-1', discountAmount: 50000, status: 'APPLIED', createdAt: '2026-11-25T02:00:00Z' }] } };
  const html = renderToStaticMarkup(<VoucherDetailScreen />);
  expect(html).toContain('order-1'); expect(html).not.toContain('Chưa có lượt sử dụng');
  expect(state.disabled['Trước']).toBe(true); expect(state.disabled['Sau']).toBe(false);
});
it('supports load failure and retry without showing unavailable voucher data', () => {
  state.detail = undefined; state.error = 'Không tải được voucher.';
  expect(renderToStaticMarkup(<VoucherDetailScreen />)).toContain(state.error);
  state.actions['Thử lại'](); expect(state.reload).toHaveBeenCalledOnce();
  expect(state.actions['Sao chép voucher']).toBeUndefined();
});
