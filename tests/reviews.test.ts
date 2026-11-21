import { expect, it } from 'vitest';
import { emptyReviewFilters, mapReviewPage, replyError, reviewQuery } from '../src/features/reviews';

const review = { id: 'r', productId: 'p', productName: 'Product', productImageUrl: null, variantName: 'M', orderId: 'order-1', orderCode: 'BCA01', displayName: 'Buyer', rating: 5, content: 'Great', imageUrls: ['https://example.test/review.jpg'], createdAt: '2026-11-21T08:00:00Z', revision: 'v1', reply: null };
it('maps reviews and public shop replies, omitting unsafe image URLs', () => {
  const page = mapReviewPage({ page: 1, totalPages: 1, totalItems: 1, items: [{ ...review, imageUrls: ['javascript:alert(1)', ...review.imageUrls], reply: { content: 'Thank you', storeName: 'Shop', updatedAt: review.createdAt } }] });
  expect(page.items[0].reply?.content).toBe('Thank you');
  expect(page.items[0].orderId).toBe('order-1');
  expect(page.items[0].imageUrls).toEqual(review.imageUrls);
});
it.each([null, {}, { page: 1, totalPages: 1, totalItems: 1, items: [{ ...review, rating: 6 }] }, { page: 1, totalPages: 1, totalItems: 1, items: [{ ...review, createdAt: 'bad' }] }])('rejects invalid API data', value => {
  expect(() => mapReviewPage(value)).toThrow();
});
it('builds rating, reply, search and Vietnam-date boundaries for server pagination', () => {
  const query = new URLSearchParams(reviewQuery({ rating: 2, replied: false, search: ' BCA01 ', from: '2026-11-01', to: '2026-11-21' }, 2));
  expect(Object.fromEntries(query)).toEqual({ page: '2', pageSize: '20', rating: '2', replied: 'false', search: 'BCA01', from: '2026-11-01T00:00:00+07:00', to: '2026-11-21T23:59:59.999+07:00' });
});
it.each([['2026-11-31', ''], ['invalid', ''], ['2026-11-22', '2026-11-21']])('rejects invalid or reversed date filters', (from, to) => {
  expect(() => reviewQuery({ ...emptyReviewFilters, from, to }, 1)).toThrow();
});
it('validates trimmed replies without rejecting the maximum valid content', () => {
  expect(replyError('   ')).toBeTruthy();
  expect(replyError('a'.repeat(2001))).toBeTruthy();
  expect(replyError('a'.repeat(2000))).toBeNull();
  expect(replyError(' Thank you ')).toBeNull();
});
