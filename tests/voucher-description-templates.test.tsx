import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { TemplatePicker } from '../src/components/vouchers/VoucherDescriptionTemplates';
import { voucherDraft } from '../src/features/vouchers';

const state = vi.hoisted(() => ({ actions: {} as Record<string, () => void>, dismiss: () => {} }));
vi.mock('react-native', () => {
  const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return { View: Container, Text: Container, ScrollView: Container,
    Modal: ({ children, onRequestClose }: { children: React.ReactNode; onRequestClose: () => void }) => { state.dismiss = onRequestClose; return <section>{children}</section>; },
    Pressable: ({ children, accessibilityLabel, onPress }: { children?: React.ReactNode; accessibilityLabel: string; onPress: () => void }) => { state.actions[accessibilityLabel] = onPress; return <button>{children}</button>; } };
});
vi.mock('lucide-react-native', () => Object.fromEntries(['Check', 'ChevronDown', 'FileText', 'Percent', 'TicketPercent', 'X'].map(name => [name, () => null])));
vi.mock('../src/theme', () => ({ colors: {}, ui: {} }));
vi.mock('../src/components/ui', () => ({ Button: ({ title, onPress }: { title: string; onPress: () => void }) => { state.actions[title] = onPress; return <button>{title}</button>; } }));
beforeEach(() => { state.actions = {}; });

it('previews both template choices without applying until explicitly selected', () => {
  const apply = vi.fn();
  const html = renderToStaticMarkup(<TemplatePicker draft={{ ...voucherDraft(), discountValue: '20000', minOrderAmount: '200000' }} automatic={false} onClose={vi.fn()} onApply={apply} />);
  for (const text of ['Giảm số tiền', 'Giảm phần trăm', 'Khách hàng sẽ đọc', 'Giảm 20.000đ cho đơn hàng từ 200.000đ.']) expect(html).toContain(text);
  expect(apply).not.toHaveBeenCalled();
  state.actions['Dùng mẫu này'](); expect(apply).toHaveBeenCalledExactlyOnceWith('FIXED');
});
it('makes replacing custom content explicit and previews the percentage cap', () => {
  const apply = vi.fn();
  const html = renderToStaticMarkup(<TemplatePicker draft={{ ...voucherDraft(), discountType: 'PERCENT', discountValue: '10', maxDiscount: '50000', minOrderAmount: '200000', description: 'Existing custom description' }} automatic={false} onClose={vi.fn()} onApply={apply} />);
  expect(html).toContain('Giảm 10%, tối đa 50.000đ cho đơn hàng từ 200.000đ.');
  expect(html).toContain('thay nội dung mô tả hiện tại');
  state.actions['Thay bằng mẫu này'](); expect(apply).toHaveBeenCalledWith('PERCENT');
});
it('does not replace any content on close, backdrop, system dismissal or cancellation', () => {
  const apply = vi.fn(), close = vi.fn();
  renderToStaticMarkup(<TemplatePicker draft={{ ...voucherDraft(), description: 'Keep this description' }} automatic={false} onClose={close} onApply={apply} />);
  state.actions['Để sau'](); state.actions['Đóng chọn mẫu'](); state.actions['Đóng nền chọn mẫu'](); state.dismiss();
  expect(close).toHaveBeenCalledTimes(4); expect(apply).not.toHaveBeenCalled();
});
