import { expect, it } from 'vitest';
import { mapOrderDetail } from '../src/features/order-detail';

export const detailInput = () => ({
  id: 'o1', code: 'BCA01', status: 'COMPLETED', customer: 'Người nhận', phone: '0901234567', address: 'Địa chỉ lúc đặt hàng',
  createdAt: '2026-11-18T03:00:00Z', subtotal: 200000, discount: 20000, shippingFee: 30000, shippingDiscount: 10000, total: 200000,
  note: 'Gọi trước khi giao\nĐóng gói cẩn thận', paymentStatus: 'PAID', paymentMethod: 'BANK_TRANSFER', paidAt: '2026-11-18T03:01:00Z',
  confirmedAt: '2026-11-18T03:05:00Z', completedAt: null, cancelledAt: null,
  items: [{ id: 'line', productId: 'p1', variantId: 'v1', name: 'Tên lúc đặt', sku: 'SKU-SNAPSHOT', variantName: 'Đỏ / M', imageUrl: 'https://example.test/one.jpg', quantity: 2, price: 100000, discount: 20000, total: 180000 }],
  shipments: [{ id: 's1', carrier: 'GHN', trackingCode: 'GHN123', status: 'DELIVERED', shippedAt: '2026-11-18T04:00:00Z', deliveredAt: null }],
  history: [{ oldStatus: 'PENDING', newStatus: 'CONFIRMED', note: 'Đã gọi xác nhận với khách', createdAt: '2026-11-18T03:05:00Z' }],
  vouchers: [{ code: 'SHOP20', name: 'Giảm giá cửa hàng', discountType: 'FIXED', discount: 20000 }],
});

it('preserves notes, historical SKU/prices, payment, shipment and history details', () => {
  const order = mapOrderDetail(detailInput());
  expect(order.note).toContain('\n');
  expect(order.items[0]).toMatchObject({ sku: 'SKU-SNAPSHOT', variantName: 'Đỏ / M', price: 100000, discount: 20000, total: 180000 });
  expect(order.paymentMethod).toBe('BANK_TRANSFER');
  expect(order.shipments[0].trackingCode).toBe('GHN123');
  expect(order.history[0].note).toContain('xác nhận');
  expect(order.total).toBe(200000);
  expect(order.vouchers[0].code).toBe('SHOP20');
});
it('keeps absent optional metadata explicit without assuming COD', () => {
  const order = mapOrderDetail({ ...detailInput(), note: '', paymentMethod: null, paidAt: null, shipments: [], history: [], vouchers: [], items: [{ ...detailInput().items[0], imageUrl: null, variantName: null }] });
  expect(order.paymentMethod).toBeNull();
  expect(order.items[0].imageUrl).toBeUndefined();
  expect(order.shipments).toEqual([]);
});
it('rejects malformed details instead of displaying incomplete or unsafe data', () => {
  for (const change of [{ note: {} }, { paidAt: 'invalid' }, { shipments: null }, { history: [{}] }, { items: [{ ...detailInput().items[0], imageUrl: 'javascript:alert(1)' }] }, { items: [{ ...detailInput().items[0], imageUrl: 'https://user:secret@example.test/a.jpg' }] }]) expect(() => mapOrderDetail({ ...detailInput(), ...change })).toThrow();
});
