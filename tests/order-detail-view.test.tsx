import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { OrderDetailView } from '../src/components/orders/OrderDetailView';
import type { OrderDetail } from '../src/features/order-detail';

const state = vi.hoisted(() => ({ width: 1280 }));
function Container({ children }: { children?: React.ReactNode }) { return <div>{children}</div>; }
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, View: Container, Text: Container, StyleSheet: { create: (styles: unknown) => styles }, useWindowDimensions: () => ({ width: state.width }) }));
vi.mock('../src/components/ui', () => ({ Card: Container, Button: ({ title }: { title: string }) => <button>{title}</button>, StatusBadge: () => <span>Đang giao</span>, ProductPicture: ({ imageUrl }: { imageUrl?: string }) => <img src={imageUrl} alt="Ảnh sản phẩm" /> }));
const order: OrderDetail = {
  id: 'o1', code: 'BCA123', customer: 'Nguyễn An', phone: '0901234567', address: 'Địa chỉ đã lưu khi đặt hàng', status: 'shipping', shipping: 30000,
  subtotal: 200000, discount: 20000, shippingDiscount: 10000, total: 200000, createdAt: '2026-11-18T03:00:00Z',
  note: 'Gọi trước khi giao\nĐóng gói cẩn thận <script>không chạy</script>', paymentStatus: 'PAID', paymentMethod: 'BANK_TRANSFER', paidAt: '2026-11-18T03:01:00Z',
  confirmedAt: '2026-11-18T03:05:00Z', completedAt: null, cancelledAt: null,
  items: [{ id: 'line', productId: 'p', name: 'Sản phẩm lúc đặt', sku: 'HISTORIC-SKU', quantity: 2, price: 100000, total: 180000, discount: 20000, variantId: 'v', variantName: 'Đỏ / M', imageUrl: 'https://example.test/product.jpg' }],
  shipments: [{ id: 's', carrier: 'GHN', trackingCode: 'GHN123', status: 'SHIPPING', shippedAt: '2026-11-18T04:00:00Z', deliveredAt: null }],
  history: [{ oldStatus: 'PENDING', newStatus: 'CONFIRMED', note: 'Đã gọi xác nhận với khách', createdAt: '2026-11-18T03:05:00Z' }],
  vouchers: [{ code: 'SHOP20', name: 'Ưu đãi cửa hàng', discountType: 'FIXED', discount: 20000 }],
};
it.each([320, 768, 1280])('renders all operational order details and full multiline notes at %ipx', width => {
  state.width = width;
  const html = renderToStaticMarkup(<OrderDetailView order={order} />);
  for (const value of ['Nguyễn An', '0901234567', order.address, 'Gọi trước khi giao\nĐóng gói cẩn thận', 'HISTORIC-SKU', 'Đỏ / M', '180.000', '200.000', 'Chuyển khoản ngân hàng', 'Đã thanh toán', 'GHN123', 'Đã gọi xác nhận với khách', 'SHOP20', 'https://example.test/product.jpg']) expect(html).toContain(value);
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('Thanh toán khi nhận hàng');
  expect(html).not.toContain('<button>');
});
it('makes missing notes, shipments, history and method explicit', () => {
  const html = renderToStaticMarkup(<OrderDetailView order={{ ...order, note: '', paymentMethod: null, shipments: [], history: [], vouchers: [] }} />);
  for (const value of ['Khách hàng không để lại ghi chú.', 'Chưa có vận đơn.', 'Chưa có lịch sử xử lý.', 'Chưa có thông tin']) expect(html).toContain(value);
  expect(html).not.toContain('Thanh toán khi nhận hàng');
});
it('shows cancellation timestamps', () => {
  expect(renderToStaticMarkup(<OrderDetailView order={{ ...order, status: 'cancelled', cancelledAt: '2026-11-18T05:00:00Z' }} />)).toContain('Ngày hủy đơn');
});

it.each(['shipping', 'completed', 'cancelled', 'refunded'] as const)('does not expose seller transitions for %s orders', status => {
  const html = renderToStaticMarkup(<OrderDetailView order={{ ...order, status }} />);
  expect(html).not.toContain('<button>');
});
