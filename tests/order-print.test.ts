import { expect, it } from 'vitest';
import type { OrderDetail } from '../src/features/order-detail';
import { buildOrderPrintDocument, orderPrintData } from '../src/features/order-print-document';

export const order: OrderDetail = {
  id: 'order-1', code: 'BCA123', customer: 'Nguyễn An', phone: '0901234567', address: '12 Nguyễn Huệ, Phường Sài Gòn, TP Hồ Chí Minh', createdAt: '2026-11-19T02:20:00Z',
  status: 'ready_to_ship', shipping: 42900, subtotal: 19000, discount: 0, shippingDiscount: 0, total: 61900,
  note: 'Gọi trước khi giao', paymentStatus: 'UNPAID', paymentMethod: 'COD', paidAt: null, confirmedAt: '2026-11-19T02:21:00Z', completedAt: null, cancelledAt: null,
  items: [{ id: 'line', productId: 'p', name: 'Kẹp tóc càng cua', sku: 'CLIP-BLACK', variantName: 'Màu đen', variantId: 'v', quantity: 1, price: 19000, total: 19000, discount: 0 }],
  shipments: [{ id: 'shipment', carrier: 'GHN', trackingCode: 'LYCUTR', status: 'ready_to_pick', shippedAt: null, deliveredAt: null }], history: [], vouchers: [],
};
const shop = { name: 'Cửa hàng QQ', phone: '0900000000', address: 'Địa chỉ cửa hàng' };

it('uses the stored order totals and real active tracking code for the packing slip', () => {
  expect(orderPrintData(order)).toMatchObject({ codAmount: 61900, barcodeValue: 'LYCUTR', barcodeLabel: 'Mã vận đơn', voided: false });
  const html = buildOrderPrintDocument(order, shop);
  for (const text of ['PHIẾU ĐƠN HÀNG', 'Cửa hàng QQ', 'Nguyễn An', 'Màu đen', '61.900', 'LYCUTR', '<svg', '@page', '105mm 148mm']) expect(html).toContain(text);
  expect(html).not.toContain('<script'); expect(html).not.toContain('src="https://');
});
it('prints the product variant without SKU codes anywhere in the document', () => {
  const html = buildOrderPrintDocument(order, shop);
  expect(html).toContain('Kẹp tóc càng cua'); expect(html).toContain('Màu đen');
  expect(html).not.toContain('CLIP-BLACK'); expect(html).not.toContain('SKU:');
  expect(buildOrderPrintDocument({ ...order, items: [{ ...order.items[0], variantName: null }] }, shop)).not.toContain('CLIP-BLACK');
});
it('only exposes the first three and last two digits of recipient and store phones', () => {
  const html = buildOrderPrintDocument(order, shop);
  expect(html).toContain('090*****67'); expect(html).toContain('090*****00');
  expect(html).not.toContain(order.phone); expect(html).not.toContain(shop.phone);
});
it.each([['090 123 45 67', '090*****67'], ['+84 901 234 567', '849******67'], ['12345', '*****'], ['', 'Chưa có thông tin']])('masks formatted or incomplete phone %s safely', (phone, expected) => {
  const html = buildOrderPrintDocument({ ...order, phone }, shop);
  expect(html).toContain(`<p class="phone">${expected}</p>`);
});
it.each(['PAID', 'REFUNDED', 'CANCELLED'])('never requests COD for payment status %s', paymentStatus => {
  expect(orderPrintData({ ...order, paymentStatus }).codAmount).toBe(0);
});
it.each(['cancelled', 'refunded', 'completed'] as const)('never requests COD again for order status %s', status => {
  expect(orderPrintData({ ...order, status }).codAmount).toBe(0);
});
it('marks voided orders prominently and does not create a carrier label from cancelled shipments', () => {
  const cancelled = { ...order, status: 'cancelled' as const, shipments: [{ ...order.shipments[0], status: 'cancel' }] };
  expect(orderPrintData(cancelled)).toMatchObject({ barcodeValue: 'BCA123', barcodeLabel: 'Mã đơn hàng', voided: true });
  expect(buildOrderPrintDocument(cancelled, shop)).toContain('KHÔNG GIAO HÀNG');
});
it('uses an explicitly labelled order barcode when no shipment exists', () => {
  expect(orderPrintData({ ...order, shipments: [] })).toMatchObject({ barcodeValue: 'BCA123', barcodeLabel: 'Mã đơn hàng' });
});
it('does not assume COD when payment metadata is missing', () => {
  expect(orderPrintData({ ...order, paymentMethod: null }).codAmount).toBeNull();
  expect(orderPrintData({ ...order, paymentMethod: 'BANK_TRANSFER' }).codAmount).toBe(0);
});
it('escapes customer, product, order and store content instead of injecting HTML', () => {
  const html = buildOrderPrintDocument({ ...order, customer: '<img src=x onerror=alert(1)>', code: '"><script>alert(1)</script>', note: 'Hello & goodbye', items: [{ ...order.items[0], name: '<script>attack()</script>' }] }, { ...shop, name: '<iframe src=x></iframe>' });
  expect(html).not.toContain('<img'); expect(html).not.toContain('<script'); expect(html).not.toContain('<iframe');
  expect(html).toContain('&lt;img'); expect(html).toContain('Hello &amp; goodbye');
});
it('keeps long product lists and customer notes without fixed-height clipping', () => {
  const items = Array.from({ length: 30 }, (_, i) => ({ ...order.items[0], id: String(i), name: `Sản phẩm ${i + 1}` }));
  const html = buildOrderPrintDocument({ ...order, items }, shop);
  expect(html).toContain('Sản phẩm 30'); expect(html).toContain('table-header-group'); expect(html).toContain('break-inside: avoid');
});
