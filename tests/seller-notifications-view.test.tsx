import React, { type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { SellerNotificationsView } from '../src/components/notifications/SellerNotificationsView';
import type { SellerNotification } from '../src/features/notifications';

const state = vi.hoisted(() => ({ width: 1280, actions: {} as Record<string, () => void> }));
vi.mock('react-native', () => {
  const Container = ({ children, accessibilityLabel }: { children?: React.ReactNode; accessibilityLabel?: string }) => <div aria-label={accessibilityLabel}>{children}</div>;
  return { Platform: { OS: 'web' }, View: Container, ScrollView: Container, Text: Container, StyleSheet: { create: (styles: unknown) => styles }, useWindowDimensions: () => ({ width: state.width }),
    Pressable: ({ children, accessibilityLabel, disabled, onPress }: { children?: React.ReactNode; accessibilityLabel: string; disabled?: boolean; onPress: () => void }) => { if (!disabled) state.actions[accessibilityLabel] = onPress; return <button aria-label={accessibilityLabel} disabled={disabled}>{children}</button>; } };
});
vi.mock('lucide-react-native', () => Object.fromEntries(['Bell', 'BellOff', 'Check', 'ChevronDown', 'ChevronRight', 'Clock3', 'Megaphone', 'Package', 'Store'].map(name => [name, () => null])));
const items: SellerNotification[] = [
  { id: 'order', title: 'Đơn hàng mới BCA123', body: 'Có đơn hàng mới đang chờ shop xác nhận.', targetType: 'Order', targetId: 'order-1', readAt: null, createdAt: '2026-11-21T02:27:00Z' },
  { id: 'shop', title: 'Cửa hàng được cập nhật', body: 'Thông tin cửa hàng đã được lưu.', targetType: 'Store', readAt: '2026-11-21T02:00:00Z', createdAt: '2026-11-20T02:00:00Z' },
];
const props = (): ComponentProps<typeof SellerNotificationsView> => ({ items, category: 'all', status: 'all', sort: 'newest', page: 1, onCategory: vi.fn(), onStatus: vi.fn(), onSort: vi.fn(), onPage: vi.fn(), onOpen: vi.fn(), onReadAll: vi.fn(), onRetry: vi.fn() });
beforeEach(() => { state.width = 1280; state.actions = {}; });

it.each([390, 1280])('renders the reference categories, real counts and notification content at %ipx', width => {
  state.width = width;
  const html = renderToStaticMarkup(<SellerNotificationsView {...props()} />);
  for (const text of ['Tất cả thông báo', 'Đơn hàng', 'Cửa hàng', 'Sản phẩm', 'Hệ thống', 'Chưa đọc (1)', 'Đã đọc', items[0].title, items[1].body, 'Đánh dấu tất cả đã đọc']) expect(html).toContain(text);
  expect(html).not.toContain('Tất cả ('); expect(html).not.toContain('Đã đọc (');
});
it('wires category, status, open, mark-all and page actions without nested buttons', () => {
  const p = props();
  const html = renderToStaticMarkup(<SellerNotificationsView {...p} />);
  state.actions['Đơn hàng'](); state.actions['Chưa đọc (1)'](); state.actions[`${items[0].title}, Chưa đọc`](); state.actions['Đánh dấu tất cả đã đọc']();
  expect(p.onCategory).toHaveBeenCalledWith('orders'); expect(p.onStatus).toHaveBeenCalledWith('unread'); expect(p.onOpen).toHaveBeenCalledWith(items[0]); expect(p.onReadAll).toHaveBeenCalledOnce();
  let depth = 0;
  for (const [tag] of html.matchAll(/<\/?button\b[^>]*>/g)) { depth += tag.startsWith('</') ? -1 : 1; expect(depth).toBeLessThanOrEqual(1); }
});
it('applies combined filters and keeps category totals independent of read status', () => {
  const html = renderToStaticMarkup(<SellerNotificationsView {...props()} category="store" status="read" />);
  expect(html).toContain(items[1].body); expect(html).not.toContain(items[0].title);
  expect(html).toContain('Chưa đọc'); expect(html).not.toContain('Chưa đọc (0)'); expect(html).not.toContain('Tất cả (');
});

it('hides all numeric badges once every notification is read while retaining the history', () => {
  const html = renderToStaticMarkup(<SellerNotificationsView {...props()} items={items.map(item => ({ ...item, readAt: '2026-11-21T03:00:00Z' }))} />);
  expect(html).toContain(items[0].title); expect(html).toContain(items[1].body);
  expect(html).not.toContain('thông báo chưa đọc"');
  expect(html).not.toMatch(/(?:Tất cả|Chưa đọc|Đã đọc) \(\d+\)/);
});
it('blocks writes while busy and when the inbox is already read', () => {
  renderToStaticMarkup(<SellerNotificationsView {...props()} busy />);
  expect(state.actions['Đánh dấu tất cả đã đọc']).toBeUndefined(); expect(state.actions[`${items[0].title}, Chưa đọc`]).toBeUndefined();
  renderToStaticMarkup(<SellerNotificationsView {...props()} items={[items[1]]} />);
  expect(state.actions['Đánh dấu tất cả đã đọc']).toBeUndefined();
});
it('shows distinct loading, error and empty states', () => {
  expect(renderToStaticMarkup(<SellerNotificationsView {...props()} items={undefined} loading />)).toContain('Đang tải thông báo');
  const error = renderToStaticMarkup(<SellerNotificationsView {...props()} items={undefined} error="offline" />);
  expect(error).toContain('offline'); expect(error).not.toContain('Chưa có thông báo');
  expect(renderToStaticMarkup(<SellerNotificationsView {...props()} items={[]} />)).toContain('Chưa có thông báo');
});
it('paginates filtered rows and exposes the next-page action', () => {
  const p = props();
  renderToStaticMarkup(<SellerNotificationsView {...p} items={Array.from({ length: 11 }, (_, index) => ({ ...items[0], id: String(index), title: `Notice ${index}` }))} />);
  expect(Object.keys(state.actions).filter(label => label.startsWith('Notice'))).toHaveLength(10);
  state.actions['Trang thông báo sau'](); expect(p.onPage).toHaveBeenCalledWith(2);
});
