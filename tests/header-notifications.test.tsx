import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { HeaderNotifications } from '../src/components/HeaderNotifications';
import NotificationsPage from '../app/notifications';
import { MobileNavigation } from '../src/components/MobileNavigation';

const state = vi.hoisted(() => ({ pathname: '/', unread: false }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ hasUnreadNotifications: state.unread, user: { id: 'test-seller' } }) }));
vi.mock('../src/navigation/tabs', () => ({ DESKTOP_HEADER_WIDTH: 1024, sellerTabs: [] }));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock('expo-router', () => ({
  usePathname: () => state.pathname,
  Link: ({ href, children, 'aria-current': current }: { href: string; children: React.ReactNode; 'aria-current'?: 'page' }) => <a href={href} aria-current={current}>{children}</a>,
}));

vi.mock('react-native', () => {
  const Container = ({ children, accessibilityLabel }: { children?: React.ReactNode; accessibilityLabel?: string }) => <div aria-label={accessibilityLabel}>{children}</div>;
  return {
    Platform: { OS: 'web' },
    useWindowDimensions: () => ({ width: 390 }),
    View: Container, Text: Container, ScrollView: Container, ActivityIndicator: () => null,
    Modal: () => { throw new Error('Notifications must use a dedicated page'); },
    Pressable: ({ children, accessibilityRole, accessibilityLabel }: { children?: React.ReactNode; accessibilityRole?: string; accessibilityLabel?: string }) => accessibilityRole === 'button'
      ? <button aria-label={accessibilityLabel}>{children}</button> : <div>{children}</div>,
    StyleSheet: { create: (styles: unknown) => styles, flatten: (styles: unknown[]) => Object.assign({}, ...styles) },
  };
});
vi.mock('lucide-react-native', () => Object.fromEntries(['MoreHorizontal', 'Bell', 'BellOff', 'Check', 'X', 'Settings', 'ChevronDown', 'ChevronRight', 'Clock3', 'Megaphone', 'Package', 'Store'].map(name => [name, () => null])));
vi.mock('../src/services/api', () => ({ api: { get: vi.fn(), put: vi.fn() } }));

beforeEach(() => { state.pathname = '/'; state.unread = false; });

it('links directly to the notifications page without rendering popup contents', () => {
  const html = renderToStaticMarkup(<HeaderNotifications />);
  expect(html).toContain('href="/notifications"');
  expect(html).not.toContain('Đóng');
  expect(html).not.toContain('aria-current="page"');
});

it('marks the notifications navigation link as the current page', () => {
  state.pathname = '/notifications';
  expect(renderToStaticMarkup(<HeaderNotifications />)).toContain('aria-current="page"');
});

it('renders the standalone route with its title and initial loading state', () => {
  const html = renderToStaticMarkup(<NotificationsPage />);
  expect(html).toContain('Thông báo');
  expect(html).toContain('aria-label="Đang tải thông báo"');
  expect(html).not.toContain('Đóng');
});

it.each([['desktop', HeaderNotifications], ['mobile', MobileNavigation]] as const)('shows an unread indicator on %s and clears it after all notifications are read', (_, Component) => {
  state.unread = true;
  expect(renderToStaticMarkup(<Component />)).toContain('Có thông báo chưa đọc');
  state.unread = false;
  expect(renderToStaticMarkup(<Component />)).not.toContain('Có thông báo chưa đọc');
});
