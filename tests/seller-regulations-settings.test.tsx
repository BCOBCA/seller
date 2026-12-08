import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import StoreScreen from '../src/screens/StoreScreen';

vi.mock('react-native', () => ({ View: 'div', Text: 'span', ScrollView: 'main', Pressable: 'button', StyleSheet: { create: (value: unknown) => value }, useWindowDimensions: () => ({ width: 1280 }) }));
vi.mock('expo-router', () => ({ Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock('lucide-react-native', () => Object.fromEntries(['ArrowLeft', 'ChevronRight', 'FileText', 'Wallet', 'Warehouse'].map(name => [name, () => null])));
vi.mock('../src/components/ui', () => ({ Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock('../src/components/store/StoreProfileEditor', () => ({ StoreProfileEditor: () => <div>Cài đặt hiển thị</div> }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ shop: {id:'shop'}, stores: [], selectStore: vi.fn() }) }));
vi.mock('../src/theme', () => ({ colors: {}, ui: {}, sectionHeading: {} }));

it('opens the policy route from settings immediately before display settings', () => {
  const html = renderToStaticMarkup(<StoreScreen settings />);
  expect(html).toContain('href="/seller-regulations"');
  expect(html.indexOf('Quy định dành cho nhà bán hàng')).toBeLessThan(html.indexOf('Cài đặt hiển thị'));
  expect(renderToStaticMarkup(<StoreScreen />)).not.toContain('href="/seller-regulations"');
});
