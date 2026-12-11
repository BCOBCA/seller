import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { SellerGate } from '../src/components/SellerGate';

const state = vi.hoisted(() => ({ phase: 'loading', error: 'Không có kết nối', reload: vi.fn(), onboard: vi.fn(), logout: vi.fn() }));
vi.mock('react-native', () => ({
  View: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
  ActivityIndicator: () => <span data-testid="loading" />,
}));
vi.mock('../src/theme', () => ({ colors: { primary: '#E33' }, ui: {} }));
vi.mock('../src/features/store', () => ({ useSeller: () => state }));
vi.mock('../src/screens/AuthScreen', () => ({ default: () => <span>Đăng nhập</span> }));
vi.mock('../src/components/ui', () => ({
  Card: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  Button: ({ title }: { title: string }) => <button>{title}</button>,
}));

it.each(['loading', 'restoring'])('shows only the spinner and loading message during %s', phase => {
  state.phase = phase;
  const html = renderToStaticMarkup(<SellerGate>Nội dung cửa hàng</SellerGate>);
  expect(html).toContain('data-testid="loading"');
  expect(html).toContain('Đang tải dữ liệu');
  for (const text of ['<section', '<button', 'Đăng xuất', 'BE', 'Nội dung cửa hàng']) expect(html).not.toContain(text);
});

it.each(['empty', 'error'])('keeps recovery controls for %s', phase => {
  state.phase = phase;
  const html = renderToStaticMarkup(<SellerGate>Nội dung cửa hàng</SellerGate>);
  expect(html).toContain('Tải lại');
  expect(html).toContain('Đăng xuất');
  expect(html).toContain(phase === 'empty' ? 'Tạo cửa hàng' : state.error);
});

it.each(['ready', 'signed_out'])('keeps the expected screen for %s', phase => {
  state.phase = phase;
  expect(renderToStaticMarkup(<SellerGate>Nội dung cửa hàng</SellerGate>)).toContain(phase === 'ready' ? 'Nội dung cửa hàng' : 'Đăng nhập');
});
