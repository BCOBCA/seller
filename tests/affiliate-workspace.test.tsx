import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import AffiliateScreen from '../src/screens/AffiliateScreen';
import type { ManagedAffiliateProduct } from '../src/features/affiliate';

const state = vi.hoisted(() => ({ width: 1280, storeId: 'my-shop', paths: [] as (string | null)[], suspended: false }));
function Container({ children }: React.PropsWithChildren) { return <div>{children}</div>; }
vi.mock('react-native', () => ({
  View: Container, ScrollView: Container, Text: ({ children }: React.PropsWithChildren) => <span>{children}</span>,
  Pressable: ({ children, accessibilityLabel, accessibilityRole, disabled }: React.PropsWithChildren<{ accessibilityLabel?: string; accessibilityRole?: string; disabled?: boolean }>) => <button aria-label={accessibilityLabel} role={accessibilityRole} disabled={disabled}>{children}</button>,
  TextInput: ({ accessibilityLabel, value }: { accessibilityLabel: string; value: string }) => <input aria-label={accessibilityLabel} value={value} readOnly />,
  Modal: ({ visible, children }: React.PropsWithChildren<{ visible: boolean }>) => visible ? <div>{children}</div> : null,
  ActivityIndicator: () => <span>Đang tải</span>, StyleSheet: { create: (s: unknown) => s, absoluteFill: {} }, useWindowDimensions: () => ({ width: state.width }),
}));
vi.mock('lucide-react-native', () => Object.fromEntries(['ArrowDownUp', 'ChartNoAxesColumn', 'Check', 'CircleCheck', 'Grid2X2', 'MoreHorizontal', 'Pencil', 'Search', 'X', 'ChevronLeft', 'ChevronRight', 'ChevronsLeft', 'ChevronsRight', 'ChevronDown', 'Filter', 'BadgePercent', 'Coins', 'Info', 'Package', 'ShoppingCart', 'ChevronUp', 'Clock3', 'Handshake', 'Plus'].map(name => [name, () => null])));
vi.mock('react-native-svg', () => ({ default: Container, Path: () => null, Rect: () => null, Ellipse: () => null }));
vi.mock('../src/components/ui', () => ({ Page: Container, Card: Container, Chips: () => null, ProductPicture: () => <span>Ảnh sản phẩm</span>, EmptyState: () => <span>Không có sản phẩm</span>, Field: () => null, SearchField: () => null, Button: ({ title, disabled }: { title: string; disabled?: boolean }) => <button disabled={disabled}>{title}</button> }));
vi.mock('../src/theme', () => ({ colors: {}, ui: {}, money: (value: number) => `${value.toLocaleString('vi-VN')} ₫` }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ user: { id: 'seller-account' }, shop: { id: state.storeId } }) }));
vi.mock('../src/services/api', () => ({ api: { post: vi.fn(), put: vi.fn() } }));
vi.mock('../src/features/use-vouchers', () => ({ useVoucherResource: (path: string | null) => {
  state.paths.push(path);
  const product: ManagedAffiliateProduct = { id: 'p', name: 'Kẹp tóc thật', imageUrl: '', categoryName: 'Thời trang', storeId: 'my-shop', storeName: 'Shop', price: 19000, enabled: true, shopCommissionRate: .01, platformCommissionRate: .02, commissionRate: .03, suspended: state.suspended, suspensionReason: '', revision: 1, orderCount: 0, shopCommissionAmount: 0, platformFeeRate: .05, estimatedShopNet: 17860 };
  const data = !path ? undefined : path.includes('/summary?') ? { productCount: 1, orderCount: 0, sales: 0, pendingShopCommission: 1000, settledShopCommission: 2000 } : path.includes('/categories?') ? { items: [{ id: 'fashion', name: 'Thời trang' }] } : { items: [product], page: 1, pageSize: 20, totalItems: 1, totalPages: 1 };
  return { data, loading: false, error: '', reload: vi.fn() };
} }));
beforeEach(() => { state.width = 1280; state.storeId = 'my-shop'; state.paths = []; state.suspended = false; });

it('renders the redesigned seller workspace and requests its own shop with twenty-item paging', () => {
  const html = renderToStaticMarkup(<AffiliateScreen />);
  for (const text of ['Affiliate sản phẩm', 'Thêm sản phẩm Affiliate', 'Bộ lọc', 'Tổng hoa hồng CTV', 'Kẹp tóc thật', '19.000', 'Shop 1% + sàn 2%', 'Hiển thị 1 – 1 trên 1 sản phẩm']) expect(html).toContain(text);
  for (const text of ['Sản phẩm đang bật', 'Đơn ghi nhận', 'Giá trị ghi nhận', 'Chi phí hoa hồng đã chốt', 'Đơn hàng Affiliate', 'Lịch sử chi phí hoa hồng', 'role="tab"']) expect(html).not.toContain(text);
  expect(state.paths.some(path => /\/affiliate\/(summary|orders|commissions)/.test(path ?? ''))).toBe(false);
  const path = state.paths.find(value => value?.startsWith('/seller/affiliate/products?'))!;
  expect(Object.fromEntries(new URLSearchParams(path.split('?')[1]))).toEqual({ storeId: 'my-shop', page: '1', pageSize: '20', sort: 'newest' });
});
it('keeps suspended products visible while disabling enrollment and selection', () => {
  state.suspended = true;
  const html = renderToStaticMarkup(<AffiliateScreen />);
  expect(html).toContain('Đình chỉ');
  expect(html).toMatch(/<button[^>]*aria-label="Cấu hình Affiliate cho Kẹp tóc thật"[^>]*disabled/);
  expect(html).toMatch(/<button[^>]*aria-label="Chọn Kẹp tóc thật"[^>]*disabled/);
});
it('does not request unscoped seller data before the shop is known', () => {
  state.storeId = '';
  renderToStaticMarkup(<AffiliateScreen />);
  expect(state.paths.every(path => path === null)).toBe(true);
});

it('collapses mobile filters into a button beside search', () => {
  state.width = 390;
  const html = renderToStaticMarkup(<AffiliateScreen />);
  expect(html).toContain('aria-label="Mở bộ lọc Affiliate"');
  expect(html).not.toContain('Tổng hoa hồng CTV');
  expect(html.indexOf('Tìm sản phẩm Affiliate của shop')).toBeLessThan(html.indexOf('Mở bộ lọc Affiliate'));
});
