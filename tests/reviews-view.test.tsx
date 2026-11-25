import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { ReviewReplyDialog } from '../src/components/reviews/ReviewReplyDialog';
import { SellerReviewsView } from '../src/components/reviews/SellerReviewsView';
import { emptyReviewFilters, type SellerReview } from '../src/features/reviews';

const state = vi.hoisted(() => ({ actions: {} as Record<string, () => void>, close: undefined as undefined | (() => void) }));
vi.mock('react-native', () => {
  const Box = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return { Platform: { OS: 'web' }, StyleSheet: { create: (v: unknown) => v, absoluteFill: {} }, useWindowDimensions: () => ({ width: 390 }), View: Box, Text: Box, ScrollView: Box, KeyboardAvoidingView: Box, ActivityIndicator: () => null, Image: () => null,
    TextInput: ({ accessibilityLabel, value }: { accessibilityLabel: string; value: string }) => <textarea aria-label={accessibilityLabel} defaultValue={value} />,
    Modal: ({ children, onRequestClose }: { children: React.ReactNode; onRequestClose: () => void }) => { state.close = onRequestClose; return <section role="dialog">{children}</section>; },
    Pressable: ({ children, accessibilityLabel, disabled, onPress }: { children?: React.ReactNode; accessibilityLabel?: string; disabled?: boolean; onPress: () => void }) => { if (accessibilityLabel && !disabled) state.actions[accessibilityLabel] = onPress; return <button disabled={disabled}>{children}</button>; },
  };
});
vi.mock('lucide-react-native', () => ({ X: () => null, Star: (props: Record<string, unknown>) => <svg {...props} />, MessageSquare: () => null }));
vi.mock('../src/components/ui', () => ({ Button: ({ title, disabled, onPress }: { title: string; disabled?: boolean; onPress: () => void }) => { if (!disabled) state.actions[title] = onPress; return <button disabled={disabled}>{title}</button>; }, EmptyState: ({ title }: { title: string }) => <div>{title}</div> }));
const review: SellerReview = { id: 'r', productId: 'p', productName: 'Cotton shirt', productImageUrl: null, variantName: 'M', orderId: 'order-1', orderCode: 'BCA01', displayName: 'Buyer', rating: 4, content: '<script>Buyer review</script>', imageUrls: [], createdAt: '2026-11-21T08:00:00Z', revision: 'v1', reply: null };
beforeEach(() => { state.actions = {}; state.close = undefined; });
it.each([1, 4, 5])('renders %i stars without leaking native accessibility props into web SVGs', rating => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const html = renderToStaticMarkup(<ReviewReplyDialog review={{ ...review, rating }} busy={false} onClose={vi.fn()} onSubmit={vi.fn()} />);
    expect(errors).not.toHaveBeenCalled();
    expect(html.match(/<svg\b/g)).toHaveLength(5);
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(5);
    expect(html.match(/fill="#EAA924"/g)).toHaveLength(rating);
    expect(html.match(/fill="transparent"/g) ?? []).toHaveLength(5 - rating);
  } finally { errors.mockRestore(); }
});
it('shows real product/order context, reply status and escaped buyer content', () => {
  const onFilter = vi.fn(), onReply = vi.fn(), onProduct = vi.fn(), onOrder = vi.fn();
  const html = renderToStaticMarkup(<SellerReviewsView data={{ page: 1, totalPages: 1, totalItems: 1, items: [review] }} loading={false} filters={emptyReviewFilters} onFilter={onFilter} page={1} onPage={vi.fn()} onReply={onReply} onRetry={vi.fn()} onProduct={onProduct} onOrder={onOrder} />);
  expect(html).toContain('Cotton shirt'); expect(html).toContain('BCA01'); expect(html).toContain('&lt;script&gt;Buyer review');
  expect(html).toContain('Chưa phản hồi');
  state.actions['Lọc 2 sao'](); expect(onFilter).toHaveBeenCalledWith({ ...emptyReviewFilters, rating: 2 });
  state.actions['Phản hồi'](); expect(onReply).toHaveBeenCalledWith(review);
  state.actions['Xem sản phẩm'](); expect(onProduct).toHaveBeenCalledWith(review);
  state.actions['Xem đơn hàng'](); expect(onOrder).toHaveBeenCalledWith(review);
});
it('renders the reply dialog without nested buttons and requires content', () => {
  const close = vi.fn();
  const html = renderToStaticMarkup(<ReviewReplyDialog review={review} busy={false} onClose={close} onSubmit={vi.fn()} />);
  expect(html).toContain('role="dialog"'); expect(html).toContain('disabled="">Gửi phản hồi');
  let depth = 0; for (const [tag] of html.matchAll(/<\/?button\b[^>]*>/g)) { depth += tag.startsWith('</') ? -1 : 1; expect(depth).toBeLessThanOrEqual(1); }
  state.actions['Đóng popup phản hồi'](); state.actions['Đóng phản hồi'](); state.close!(); expect(close).toHaveBeenCalledTimes(3);
});
it('prevents closing during submission and prefills an existing reply for editing', () => {
  const close = vi.fn();
  const replied = { ...review, reply: { content: 'Thank you', storeName: 'Shop', updatedAt: review.createdAt } };
  const html = renderToStaticMarkup(<ReviewReplyDialog review={replied} busy onClose={close} onSubmit={vi.fn()} />);
  expect(html).toContain('Thank you'); expect(html).toContain('Sửa phản hồi');
  expect(state.actions['Đóng phản hồi']).toBeUndefined(); state.close!(); expect(close).not.toHaveBeenCalled();
});
