import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import DashboardScreen from '../src/screens/DashboardScreen';

const state = vi.hoisted(() => ({
  range: { from: '2026-11-20', to: '2026-11-26' }, preset: 'week', hook: 0,
  actions: {} as Record<string, () => void>,
  change: undefined as undefined | ((range: { from: string; to: string }, preset: string) => void),
  push: vi.fn(),
}));
vi.mock('react', async importOriginal => {
  const actual = await importOriginal<typeof import('react')>();
  return { ...actual, useState: () => {
    const index = state.hook++;
    return index === 0
      ? [state.range, (value: typeof state.range) => { state.range = value; }]
      : [state.preset, (value: string) => { state.preset = value; }];
  } };
});
vi.mock('react-native', () => {
  const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    Platform: { OS: 'web' },
    View: Container, Text: Container, ScrollView: Container,
    StyleSheet: { create: (styles: unknown) => styles, absoluteFill: { position: 'absolute', inset: 0 } },
    useWindowDimensions: () => ({ width: 1200 }),
    Pressable: ({ children, accessibilityLabel, accessibilityRole, onPress, disabled }: { children?: React.ReactNode; accessibilityLabel?: string; accessibilityRole?: string; onPress: () => void; disabled?: boolean }) => {
      if (accessibilityLabel && !disabled) state.actions[accessibilityLabel] = onPress;
      return <button aria-label={accessibilityLabel} role={accessibilityRole} disabled={disabled}>{children}</button>;
    },
  };
});
vi.mock('expo-router', () => ({ useRouter: () => ({ navigate: vi.fn(), push: state.push }) }));
vi.mock('lucide-react-native', () => Object.fromEntries('ArrowDown ArrowRight ArrowUp BarChart3 MessageSquare CalendarDays Check CheckCircle2 ChevronDown ChevronRight ClipboardList Clock3 Info Package Plus RotateCw ShoppingCart Tag Truck Undo2 X'.split(' ').map(name => [name, () => null])));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ summary: { pending: 0, ready: 0, lowStock: 0 }, orders: [], products: [], canWrite: false, reload: vi.fn() }) }));
vi.mock('../src/components/dashboard/RevenueArtwork', () => ({ RevenueArtwork: () => null }));
vi.mock('../src/components/dashboard/RevenueChart', () => ({ RevenueChart: () => null, StatusChart: () => null }));
vi.mock('../src/components/dashboard/TopProducts', () => ({ TopProducts: () => null }));
vi.mock('../src/components/dashboard/RecentOrders', () => ({ RecentOrders: () => null }));

vi.mock('../src/components/dashboard/DateRangePicker', () => ({ DateRangePicker: ({ onChange }: { onChange: typeof state.change }) => { state.change = onChange; return null; } }));

beforeEach(() => { state.range = { from: '2026-11-20', to: '2026-11-26' }; state.preset = 'week'; state.hook = 0; state.actions = {}; state.change = undefined; });

it('opens the existing create-product route even when legacy writes are unavailable', () => {
  const html = renderToStaticMarkup(<DashboardScreen />);
  const shortcut = html.match(/<button\b[^]*?<\/button>/g)?.find(button => button.includes('Thêm sản phẩm'));
  expect(shortcut).toBeDefined();
  expect(shortcut).not.toContain('disabled');
  expect(shortcut).not.toContain('Sắp có');
  expect(state.actions['Thêm sản phẩm']).toBeTypeOf('function');
  state.actions['Thêm sản phẩm']();
  expect(state.push).toHaveBeenCalledWith('/product/new');
});

it('opens reviews from the dashboard instead of the warehouse shortcut', () => {
  const html = renderToStaticMarkup(<DashboardScreen />);
  expect(html).not.toContain('Quản lý kho');
  expect(state.actions['Xem đánh giá']).toBeTypeOf('function');
  state.actions['Xem đánh giá']();
  expect(state.push).toHaveBeenCalledWith('/reviews');
});

it('applies a custom range from the shared filter contract', () => {
  renderToStaticMarkup(<DashboardScreen />);
  const selected = { from: '2026-11-01', to: '2026-11-12' };
  state.change!(selected, 'custom');
  expect(state.range).toEqual(selected);
  expect(state.preset).toBe('custom');
});
