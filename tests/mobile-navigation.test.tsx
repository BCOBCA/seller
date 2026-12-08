import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { MobileNavigation, SellerMoreMenu } from '../src/components/MobileNavigation';

const state = vi.hoisted(() => ({ width: 390, pathname: '/messages', actions: {} as Record<string, () => void>, push: vi.fn(), close: vi.fn() }));
vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  View: ({ children, accessibilityLabel }: any) => <div aria-label={accessibilityLabel}>{children}</div>, Text: 'span',
  ScrollView: ({ children }: any) => <div>{children}</div>,
  Modal: ({ children }: any) => <div role="dialog">{children}</div>,
  Pressable: ({ children, accessibilityLabel, accessibilityState, onPress }: any) => { state.actions[accessibilityLabel] = onPress; return <button aria-label={accessibilityLabel} aria-selected={accessibilityState?.selected}>{children}</button>; },
  StyleSheet: { create: (value: unknown) => value, flatten: (value: unknown) => value, absoluteFill: {} },
  useWindowDimensions: () => ({ width: state.width }),
}));
vi.mock('expo-router', () => ({ router: { push: state.push }, usePathname: () => state.pathname, Link: ({ children, href }: any) => <a href={href}>{children}</a> }));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ hasUnreadNotifications: true }) }));
vi.mock('../src/components/NotificationBell', () => ({ NotificationBell: () => <span>bell</span> }));
vi.mock('lucide-react-native', () => Object.fromEntries(['Settings', 'MoreHorizontal', 'X', 'ChevronRight', 'ClipboardList', 'Handshake', 'LayoutDashboard', 'MessageCircle', 'Package', 'Store'].map(name => [name, () => null])));
beforeEach(() => { state.width = 390; state.pathname = '/messages'; state.actions = {}; vi.clearAllMocks(); });

it('keeps exactly five mobile actions, including chat and unread notifications', () => {
  const html = renderToStaticMarkup(<MobileNavigation />);
  expect(Object.keys(state.actions)).toEqual(['Tổng quan', 'Đơn hàng', 'Tin nhắn', 'Thông báo, có thông báo chưa đọc', 'Thêm']);
  expect(html).toContain('aria-label="Tin nhắn" aria-selected="true"');
  expect(html).not.toContain('href="/products"');
});
it('hides the mobile footer on desktop and selects More for nested settings', () => {
  state.width = 1440; expect(renderToStaticMarkup(<MobileNavigation />)).toBe('');
  state.width = 390; state.pathname = '/warehouse-addresses';
  expect(renderToStaticMarkup(<MobileNavigation />)).toContain('aria-label="Thêm" aria-selected="true"');
});
it('keeps all remaining destinations in the sheet and closes before navigating', () => {
  renderToStaticMarkup(<SellerMoreMenu pathname="/products" bottomInset={0} onClose={state.close} />);
  for (const title of ['Sản phẩm', 'Affiliate', 'Cửa hàng', 'Cài đặt']) expect(state.actions[title]).toBeTypeOf('function');
  state.actions['Cài đặt']();
  expect(state.close).toHaveBeenCalledOnce(); expect(state.push).toHaveBeenCalledWith('/settings');
  expect(state.actions['Đóng menu thêm']).toBeUndefined();
  state.actions['Đóng nền menu thêm'](); expect(state.close).toHaveBeenCalledTimes(2);
});
