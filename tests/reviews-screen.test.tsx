import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import ReviewsScreen from '../src/screens/ReviewsScreen';
import type { SellerReview } from '../src/features/reviews';

const state = vi.hoisted(() => ({ requested: '', push: vi.fn(), selectStore: vi.fn(), actions: {} as Record<string, (review: SellerReview) => void> }));
vi.mock('react-native', () => ({ Text: 'span', View: 'div', Platform: { OS: 'web' }, StyleSheet: { create: (v: unknown) => v } }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ storeId: state.requested }), useRouter: () => ({ push: state.push }) }));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ shop: { id: 'shop-1', name: 'Shop 1' }, stores: [{ id: 'shop-1', name: 'Shop 1' }, { id: 'shop-2', name: 'Shop 2' }], user: { id: 'owner' }, selectStore: state.selectStore }) }));
vi.mock('../src/features/use-reviews', () => ({ useReviews: () => ({ key: 'shop-1/request-1', data: { items: [], totalItems: 0, totalPages: 0, page: 1 }, loading: false, reload: vi.fn() }) }));
vi.mock('../src/services/api', () => ({ api: { put: vi.fn() } }));
vi.mock('../src/components/ui', () => ({ Page: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
vi.mock('../src/components/reviews/ReviewReplyDialog', () => ({ ReviewReplyDialog: () => null }));
vi.mock('../src/components/reviews/SellerReviewsView', () => ({ SellerReviewsView: ({ onProduct, onOrder }: { onProduct: (r: SellerReview) => void; onOrder: (r: SellerReview) => void }) => { state.actions = { onProduct, onOrder }; return null; } }));
const review = { productId: 'product-1', orderId: 'order-1', orderCode: 'BCA01' } as SellerReview;
beforeEach(() => { state.requested = ''; state.push.mockReset(); state.selectStore.mockReset().mockResolvedValue(undefined); state.actions = {}; });

it('does not spread the request identity key into the reviews view', () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    renderToStaticMarkup(<ReviewsScreen />);
    expect(errors.mock.calls).toEqual([]);
  } finally { errors.mockRestore(); }
});

it('opens the actual product and order detail IDs from a review', () => {
  renderToStaticMarkup(<ReviewsScreen />);
  state.actions.onProduct(review); state.actions.onOrder(review);
  expect(state.push.mock.calls).toEqual([[{ pathname: '/product/[id]', params: { id: 'product-1' } }], [{ pathname: '/order/[id]', params: { id: 'order-1' } }]]);
  expect(state.selectStore).not.toHaveBeenCalled();
});
it('selects the reviewed shop before opening its detail from a notification', async () => {
  state.requested = 'shop-2';
  renderToStaticMarkup(<ReviewsScreen />);
  state.actions.onOrder(review);
  expect(state.selectStore).toHaveBeenCalledWith('shop-2');
  expect(state.push).not.toHaveBeenCalled();
  await Promise.resolve();
  expect(state.push).toHaveBeenCalledWith({ pathname: '/order/[id]', params: { id: 'order-1' } });
});
it('does not guess an order ID from its display code or open an unowned shop', () => {
  renderToStaticMarkup(<ReviewsScreen />);
  state.actions.onOrder({ ...review, orderId: null });
  expect(state.push).not.toHaveBeenCalled();
  state.requested = 'foreign';
  expect(renderToStaticMarkup(<ReviewsScreen />)).toContain('Không tìm thấy cửa hàng của bạn.');
});
