import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { CancelOrderForm, sellerCancellationReasons } from '../src/components/orders/CancelOrderForm';

const state = vi.hoisted(() => ({ close: undefined as undefined | (() => void), actions: {} as Record<string, () => void> }));
vi.mock('react-native', () => {
  const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    Platform: { OS: 'web' }, View: Container, Text: Container, ScrollView: Container, KeyboardAvoidingView: Container, TextInput: () => <textarea />,
    Modal: ({ children, onRequestClose }: { children: React.ReactNode; onRequestClose: () => void }) => { state.close = onRequestClose; return <section role="dialog">{children}</section>; },
    Pressable: ({ children, accessibilityLabel, disabled, onPress }: { children: React.ReactNode; accessibilityLabel: string; disabled?: boolean; onPress: () => void }) => { if (!disabled) state.actions[accessibilityLabel] = onPress; return <button aria-label={accessibilityLabel} disabled={disabled}>{children}</button>; },
  };
});
vi.mock('../src/theme', () => ({ colors: {}, ui: {} }));
vi.mock('../src/components/ui', () => ({ Button: ({ title, disabled, onPress }: { title: string; disabled?: boolean; onPress: () => void }) => { if (!disabled) state.actions[title] = onPress; return <button aria-label={title} disabled={disabled}>{title}</button>; } }));
beforeEach(() => { state.close = undefined; state.actions = {}; });

it('renders seller reasons in a popup with confirmation disabled until a reason is selected', () => {
  const html = renderToStaticMarkup(<CancelOrderForm error="Đơn đã được xác nhận" onSubmit={vi.fn()} onDismiss={vi.fn()} />);
  expect(html).toContain('role="dialog"');
  for (const reason of sellerCancellationReasons) expect(html).toContain(reason);
  expect(html).toContain('aria-label="Xác nhận hủy đơn" disabled');
  expect(html).toContain('Đơn đã được xác nhận');
  let depth = 0;
  for (const [tag] of html.matchAll(/<\/?button\b[^>]*>/g)) { depth += tag.startsWith('</') ? -1 : 1; expect(depth).toBeLessThanOrEqual(1); }
});
it('supports independent close button, backdrop, keep-order and system close controls', () => {
  const onDismiss = vi.fn();
  renderToStaticMarkup(<CancelOrderForm onSubmit={vi.fn()} onDismiss={onDismiss} />);
  state.actions['Đóng hủy đơn'](); state.actions['Đóng popup hủy đơn'](); state.actions['Giữ lại đơn hàng'](); state.close!();
  expect(onDismiss).toHaveBeenCalledTimes(4);
});
it('prevents closing while cancellation is pending', () => {
  const onDismiss = vi.fn();
  renderToStaticMarkup(<CancelOrderForm busy onSubmit={vi.fn()} onDismiss={onDismiss} />);
  expect(state.actions['Đóng hủy đơn']).toBeUndefined(); expect(state.actions['Đóng popup hủy đơn']).toBeUndefined(); expect(state.actions['Giữ lại đơn hàng']).toBeUndefined();
  state.close!(); expect(onDismiss).not.toHaveBeenCalled();
});
