import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import DashboardScreen from '../src/screens/DashboardScreen';

const state = vi.hoisted(() => ({
  period: 7, open: true, hook: 0,
  actions: {} as Record<string, () => void>,
  close: undefined as undefined | (() => void),
  push: vi.fn(),
}));
vi.mock('react', async importOriginal => {
  const actual = await importOriginal<typeof import('react')>();
  return { ...actual, useState: () => {
    const index = state.hook++;
    return index === 0
      ? [state.period, (value: number) => { state.period = value; }]
      : [state.open, (value: boolean) => { state.open = value; }];
  } };
});
vi.mock('react-native', () => {
  const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    Platform: { OS: 'web' },
    View: Container, Text: Container, ScrollView: Container,
    StyleSheet: { create: (styles: unknown) => styles, absoluteFill: { position: 'absolute', inset: 0 } },
    useWindowDimensions: () => ({ width: 1200 }),
    Modal: ({ children, visible, onRequestClose }: { children: React.ReactNode; visible: boolean; onRequestClose: () => void }) => {
      state.close = onRequestClose;
      return visible ? <section role="dialog">{children}</section> : null;
    },
    Pressable: ({ children, accessibilityLabel, accessibilityRole, onPress, disabled }: { children?: React.ReactNode; accessibilityLabel?: string; accessibilityRole?: string; onPress: () => void; disabled?: boolean }) => {
      if (accessibilityLabel && !disabled) state.actions[accessibilityLabel] = onPress;
      if (accessibilityRole === 'radio') state.actions[state.actions['option-7'] ? 'option-30' : 'option-7'] = onPress;
      return <button aria-label={accessibilityLabel} role={accessibilityRole} disabled={disabled}>{children}</button>;
    },
  };
});
vi.mock('expo-router', () => ({ useRouter: () => ({ navigate: vi.fn(), push: state.push }) }));
vi.mock('lucide-react-native', () => Object.fromEntries('ArrowDown ArrowRight ArrowUp BarChart3 MessageSquare CalendarDays Check CheckCircle2 ChevronDown ChevronRight ClipboardList Clock3 Info Package Plus RotateCw ShoppingCart Tag Truck Undo2 X'.split(' ').map(name => [name, () => null])));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ summary: { pending: 0, ready: 0, lowStock: 0 }, orders: [], products: [], canWrite: false, reload: vi.fn() }) }));
vi.mock('../src/components/dashboard/RevenueArtwork', () => ({ RevenueArtwork: () => null }));
vi.mock('../src/components/dashboard/RevenueChart', () => ({ RevenueChart: () => null }));
vi.mock('../src/components/dashboard/RecentOrders', () => ({ RecentOrders: () => null }));

beforeEach(() => { state.period = 7; state.open = true; state.hook = 0; state.actions = {}; state.close = undefined; });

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

it('opens the period popup without nesting interactive buttons', () => {
  const html = renderToStaticMarkup(<DashboardScreen />);
  expect(html).toContain('role="dialog"');
  expect(html).toContain('7 ngày gần đây');
  expect(html).toContain('30 ngày gần đây');
  let depth = 0;
  for (const [tag] of html.matchAll(/<\/?button\b[^>]*>/g)) {
    depth += tag.startsWith('</') ? -1 : 1;
    expect(depth).toBeLessThanOrEqual(1);
  }
});

it('opens reviews from the dashboard instead of the warehouse shortcut', () => {
  const html = renderToStaticMarkup(<DashboardScreen />);
  expect(html).not.toContain('Quản lý kho');
  expect(state.actions['Xem đánh giá']).toBeTypeOf('function');
  state.actions['Xem đánh giá']();
  expect(state.push).toHaveBeenCalledWith('/reviews');
});

it('selects a period and closes, and supports backdrop, close button and system close', () => {
  renderToStaticMarkup(<DashboardScreen />);
  state.actions['option-30']();
  expect(state.period).toBe(30);
  expect(state.open).toBe(false);
  for (const close of [state.actions['Đóng bộ lọc thời gian'], state.actions['Đóng'], state.close!]) {
    state.open = true;
    close();
    expect(state.open).toBe(false);
  }
});
