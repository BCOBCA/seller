import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { VoucherCalendar, VoucherDateTimeField } from '../src/components/vouchers/VoucherDateTimeField';

const state = vi.hoisted(() => ({ actions: {} as Record<string, () => void>, dismiss: () => {}, change: (_value: string) => {} }));
vi.mock('react-native', () => {
  const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return { View: Container, Text: Container, KeyboardAvoidingView: Container, ScrollView: Container, Platform: { OS: 'web' },
    Modal: ({ children, onRequestClose }: { children: React.ReactNode; onRequestClose: () => void }) => { state.dismiss = onRequestClose; return <section>{children}</section>; },
    Pressable: ({ children, onPress, accessibilityLabel }: { children: React.ReactNode; onPress: () => void; accessibilityLabel: string }) => { state.actions[accessibilityLabel] = onPress; return <button>{children}</button>; } };
});
vi.mock('lucide-react-native', () => ({ CalendarDays: () => null, X: () => null }));
vi.mock('../src/theme', () => ({ colors: {}, ui: {} }));
vi.mock('../src/components/ui', () => ({ Field: ({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) => { state.change = onChangeText; return <label>{label}: {value}</label>; }, Button: ({ title, onPress }: { title: string; onPress: () => void }) => { state.actions[title] = onPress; return <button>{title}</button>; } }));
beforeEach(() => { state.actions = {}; });

it('displays dd/mm/yyyy and converts manual input without changing the calendar or API contract', () => {
  const change = vi.fn();
  const html = renderToStaticMarkup(<VoucherDateTimeField label="Bắt đầu *" value="2026-11-25 10:06" onChange={change} />);
  expect(html).toContain('25/11/2026 10:06');
  expect(html).toContain('DD/MM/YYYY HH:mm');
  state.change('12/01/2026 09:30'); expect(change).toHaveBeenLastCalledWith('2026-01-12 09:30');
  state.change('12/01/2026 09:'); expect(change).toHaveBeenLastCalledWith('12/01/2026 09:');
});

it('keeps date and time unchanged until Apply is explicitly pressed', () => {
  const apply = vi.fn();
  const html = renderToStaticMarkup(<VoucherCalendar label="Bắt đầu *" value="2099-02-28 23:45" onApply={apply} onClose={vi.fn()} />);
  expect(html).toContain('28/02/2099');
  expect(apply).not.toHaveBeenCalled();
  state.actions['Áp dụng']();
  expect(apply).toHaveBeenCalledExactlyOnceWith('2099-02-28 23:45');
});
it('discards pending calendar edits through cancel, backdrop, close and system dismissal', () => {
  const apply = vi.fn(), close = vi.fn();
  renderToStaticMarkup(<VoucherCalendar label="Kết thúc *" value="2099-02-28 23:45" onApply={apply} onClose={close} />);
  state.actions['Ngày 20/2/2099']();
  state.actions['Hủy'](); state.actions['Đóng nền lịch'](); state.actions['Đóng lịch'](); state.dismiss();
  expect(close).toHaveBeenCalledTimes(4);
  expect(apply).not.toHaveBeenCalled();
});
