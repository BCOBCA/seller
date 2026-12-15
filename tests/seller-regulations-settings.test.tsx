import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import StoreScreen from '../src/screens/StoreScreen';

const state = vi.hoisted(() => ({ logout: vi.fn(async () => {}), logoutPress: undefined as (() => Promise<void>) | undefined }));
vi.mock('react-native', () => ({ View: 'div', Text: 'span', ScrollView: 'main', Pressable: ({ children, onPress, accessibilityLabel }: { children: React.ReactNode; onPress?: () => Promise<void>; accessibilityLabel?: string }) => {
  if (accessibilityLabel === 'Đăng xuất') state.logoutPress = onPress;
  return <button aria-label={accessibilityLabel}>{children}</button>;
}, StyleSheet: { create: (value: unknown) => value }, useWindowDimensions: () => ({ width: 1280 }) }));
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock('lucide-react-native', () => Object.fromEntries(['ArrowLeft', 'ChevronRight', 'FileText', 'Wallet', 'Warehouse', 'LogOut'].map(name => [name, () => null])));
vi.mock('../src/components/ui', () => ({ Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('../src/components/store/StoreProfileEditor', () => ({ StoreProfileEditor: () => <div>Cài đặt hiển thị</div> }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ shop: {id:'shop'}, stores: [], selectStore: vi.fn(), logout: state.logout }) }));
vi.mock('../src/theme', () => ({ colors: {}, ui: {}, sectionHeading: {} }));
beforeEach(() => { state.logoutPress = undefined; state.logout.mockClear(); });

it('offers logout at the end of settings and calls session cleanup only once while pending', async () => {
  let finish!: () => void;
  state.logout.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  const html = renderToStaticMarkup(<StoreScreen settings />);
  expect(html).toContain('aria-label="Đăng xuất"');
  expect(html.indexOf('Đăng xuất')).toBeGreaterThan(html.indexOf('Cài đặt hiển thị'));
  const first = state.logoutPress!();
  await state.logoutPress!();
  expect(state.logout).toHaveBeenCalledOnce();
  finish(); await first;
  expect(renderToStaticMarkup(<StoreScreen />)).not.toContain('aria-label="Đăng xuất"');
});

it('opens the policy route from settings immediately before display settings', () => {
  const html = renderToStaticMarkup(<StoreScreen settings />);
  expect(html).toContain('href="/seller-regulations"');
  expect(html.indexOf('Quy định dành cho nhà bán hàng')).toBeLessThan(html.indexOf('Cài đặt hiển thị'));
  expect(renderToStaticMarkup(<StoreScreen />)).not.toContain('href="/seller-regulations"');
});
