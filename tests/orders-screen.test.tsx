import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import OrdersScreen from '../src/screens/OrdersScreen';

const state = vi.hoisted(() => ({ width: 1280, products: [{ id: 'p1', imageUrl: 'https://example.test/hair-clip.jpg', art: 'gift' }] }));
function Container({ children }: { children?: React.ReactNode }) { return <div>{children}</div>; }
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, ScrollView: ({ children, horizontal }: { children: React.ReactNode; horizontal?: boolean }) => <div data-horizontal={horizontal}>{children}</div>, View: Container, Text: Container, Pressable: Container, useWindowDimensions: () => ({ width: state.width }), StyleSheet: { create: (styles: unknown) => styles } }));
vi.mock('expo-router', () => ({ useFocusEffect: () => {}, useLocalSearchParams: () => ({}), useRouter: () => ({ push: vi.fn(), setParams: vi.fn() }) }));
vi.mock('lucide-react-native', () => ({ ChevronRight: () => null, ShoppingBag: () => null }));
vi.mock('../src/components/ui', () => ({
  Button: ({ title }: { title: string }) => <button>{title}</button>,
  Card: Container, Page: ({ children, maxWidth }: { children: React.ReactNode; maxWidth: number }) => <main data-max-width={maxWidth}>{children}</main>, Chips: ({ options }: { options: { key: string; label: string }[] }) => <nav>{options.map(option => <button key={option.key} data-filter={option.key}>{option.label}</button>)}</nav>, SearchField: () => null, StatusBadge: () => <span>Chờ xác nhận</span>, EmptyState: () => null,
  ProductPicture: ({ imageUrl }: { imageUrl?: string }) => imageUrl ? <img src={imageUrl} alt="Sản phẩm" /> : <span>Chưa có ảnh</span>,
}));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ products: state.products, orders: [{ id: 'o1', customer: 'TRINH TRONG QUYEN', status: 'pending', createdAt: '2026-11-18T03:24:00Z', shipping: 0, items: [{ productId: 'p1', name: 'Kẹp Tóc Càng Cua', quantity: 1, price: 62900 }] }] }) }));

beforeEach(() => {
  state.width = 1280;
  state.products = [{ id: 'p1', imageUrl: 'https://example.test/hair-clip.jpg', art: 'gift' }];
});

it('aligns the orders page width with the seller products page', () => {
  expect(renderToStaticMarkup(<OrdersScreen />)).toContain('data-max-width="1280"');
});

it('gives aggregate returns and carrier returns distinct filter identities', () => {
  const html = renderToStaticMarkup(<OrdersScreen />);
  const keys = [...html.matchAll(/data-filter="([^"]+)"/g)].map(match => match[1]);
  expect(new Set(keys).size).toBe(keys.length);
  expect(html).toContain('data-filter="returned"');
  expect(html).toContain('data-filter="carrier_returned"');
});

it.each([320, 375, 768, 1023])('shows readable stacked orders without a horizontal table at %ipx', width => {
  state.width = width;
  const html = renderToStaticMarkup(<OrdersScreen />);
  expect(html).not.toContain('data-horizontal="true"');
  expect(html).not.toContain('Mã đơn hàng');
  for (const value of ['#o1', 'TRINH TRONG QUYEN', 'Kẹp Tóc Càng Cua', '62.900', '18/11/2026', 'Chờ xác nhận', 'src="https://example.test/hair-clip.jpg"']) expect(html).toContain(value);
});

it('shows the ordered product image and keeps the customer above the product name', () => {
  const html = renderToStaticMarkup(<OrdersScreen />);
  for (const label of ['Mã đơn hàng', 'Sản phẩm', 'Giá trị', 'Thời gian', 'Trạng thái']) expect(html).toContain(label);
  expect(html).toContain('src="https://example.test/hair-clip.jpg"');
  expect(html.indexOf('TRINH TRONG QUYEN')).toBeLessThan(html.indexOf('Kẹp Tóc Càng Cua'));
});

it('keeps historic orders visible when the product is no longer in the catalog', () => {
  state.products = [];
  const html = renderToStaticMarkup(<OrdersScreen />);
  expect(html).toContain('TRINH TRONG QUYEN');
  expect(html).toContain('Kẹp Tóc Càng Cua');
  expect(html).toContain('Chưa có ảnh');
});
