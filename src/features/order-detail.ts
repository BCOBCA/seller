import { ghnStatusLabels } from './ghn-status';
import type { Order, OrderItem } from './model';
import { mapOrder } from '../services/mappers';
import { ApiError } from '../services/client';

type DetailItem = OrderItem & { id: string; variantId: string | null; sku: string; variantName: string | null; imageUrl?: string; discount: number };
export type OrderDetail = Omit<Order, 'items'> & {
  items: DetailItem[]; note: string; paymentStatus: string; paymentMethod: string | null; paidAt: string | null;
  confirmedAt: string | null; completedAt: string | null; cancelledAt: string | null;
  shipments: { id: string; carrier: string; trackingCode: string; status: string; shippedAt: string | null; deliveredAt: string | null }[];
  history: { oldStatus: string; newStatus: string; note: string; createdAt: string }[];
  vouchers: { code: string; name: string; discountType: string; discount: number }[];
};
const invalid = () => new ApiError('Dữ liệu chi tiết đơn hàng không hợp lệ. Vui lòng tải lại.');
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid();
  return value as Record<string, unknown>;
}
function text(value: unknown): string { if (typeof value !== 'string') throw invalid(); return value; }
function nullableText(value: unknown): string | null { return value == null ? null : text(value); }
function date(value: unknown): string { const result = text(value); if (!Number.isFinite(Date.parse(result))) throw invalid(); return result; }
function nullableDate(value: unknown): string | null { return value == null ? null : date(value); }
function amount(value: unknown): number { if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw invalid(); return value; }
function list<T>(value: unknown, mapper: (item: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) throw invalid();
  return value.map(item => mapper(record(item)));
}
function image(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  const result = text(value);
  if (result.startsWith('/') && !result.startsWith('//')) return result;
  try {
    const url = new URL(result);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return result;
  } catch { /* Reject malformed URLs below. */ }
  throw invalid();
}
export function mapOrderDetail(value: unknown): OrderDetail {
  const data = record(value);
  const order = mapOrder(data);
  return { ...order, note: text(data.note), paymentStatus: text(data.paymentStatus), paymentMethod: nullableText(data.paymentMethod),
    paidAt: nullableDate(data.paidAt), confirmedAt: nullableDate(data.confirmedAt), completedAt: nullableDate(data.completedAt), cancelledAt: nullableDate(data.cancelledAt),
    items: list(data.items, item => ({
      productId: text(item.productId), name: text(item.name), quantity: amount(item.quantity), price: amount(item.price), total: amount(item.total),
      id: text(item.id), variantId: nullableText(item.variantId), sku: text(item.sku), variantName: nullableText(item.variantName), imageUrl: image(item.imageUrl), discount: amount(item.discount) })),
    shipments: list(data.shipments, item => ({ id: text(item.id), carrier: text(item.carrier), trackingCode: text(item.trackingCode), status: text(item.status), shippedAt: nullableDate(item.shippedAt), deliveredAt: nullableDate(item.deliveredAt) })),
    history: list(data.history, item => ({ oldStatus: text(item.oldStatus), newStatus: text(item.newStatus), note: text(item.note), createdAt: date(item.createdAt) })),
    vouchers: list(data.vouchers, item => ({ code: text(item.code), name: text(item.name), discountType: text(item.discountType), discount: amount(item.discount) })),
  };
}

export const paymentLabels: Record<string, string> = { UNPAID: 'Chưa thanh toán', PENDING: 'Chờ thanh toán', PAID: 'Đã thanh toán', FAILED: 'Thanh toán thất bại', PARTIALLY_REFUNDED: 'Đã hoàn tiền một phần', REFUNDED: 'Đã hoàn tiền', CANCELLED: 'Đã hủy thanh toán' };
export const methodLabels: Record<string, string> = { COD: 'Thanh toán khi nhận hàng (COD)', BANK_TRANSFER: 'Chuyển khoản ngân hàng', VNPAY: 'VNPay', MOMO: 'MoMo' };
export const shippingLabels: Record<string, string> = { PENDING: 'Chờ tạo vận đơn', CREATED: 'Đã tạo vận đơn', READY: 'Chờ lấy hàng', READY_TO_PICK: 'Chờ lấy hàng', PICKED: 'Đã lấy hàng', SHIPPING: 'Đang vận chuyển', DELIVERING: 'Đang giao hàng', DELIVERED: 'Đã giao hàng', CANCELLED: 'Đã hủy', RETURNED: 'Đã hoàn hàng', FAILED: 'Giao hàng thất bại', ...ghnStatusLabels };
export const historyLabels: Record<string, string> = { PENDING: 'Đã đặt hàng', CONFIRMED: 'Đã xác nhận', READY: 'Sẵn sàng giao hàng', SHIPPING: 'Đang giao hàng', DELIVERED: 'Giao hàng thành công', COMPLETED: 'Đã hoàn thành', CANCELLED: 'Đã hủy đơn', PARTIALLY_REFUNDED: 'Đã hoàn tiền một phần', REFUNDED: 'Đã hoàn tiền', DELIVERY_FAILED: 'Giao thất bại do sự cố', RETURNED: 'Vận chuyển đã hoàn về shop', ...Object.fromEntries(Object.entries(ghnStatusLabels).map(([status, label]) => [`GHN:${status}`, label])) };
