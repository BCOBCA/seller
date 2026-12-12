import type { Order, OrderStatus, Product, Shop } from '../features/model';
import { ApiError } from './client';
import type { ApiPage } from './client';

export type SellerShop = Shop & { id: string };
export type Summary = { revenue: number; totalOrders: number; pending: number; ready: number; shipping: number; lowStock: number };

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError('Dữ liệu API không hợp lệ.');
  return value as Record<string, unknown>;
}
function text(value: unknown): string {
  if (typeof value !== 'string') throw new ApiError('Dữ liệu chữ từ API không hợp lệ.');
  return value;
}
function number(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new ApiError('Dữ liệu số từ API không hợp lệ.');
  return value;
}
function integer(value: unknown): number {
  const result = number(value);
  if (!Number.isSafeInteger(result)) throw new ApiError('Dữ liệu số lượng không hợp lệ.');
  return result;
}
export function mapStores(value: unknown): SellerShop[] {
  if (!Array.isArray(value)) throw new ApiError('Danh sách cửa hàng không hợp lệ.');
  return value.map(item => {
    const s = object(item);
    return { id: text(s.id), name: text(s.name), phone: text(s.phone), address: text(s.address) };
  });
}
export function mapProduct(value: unknown): Product {
  const p = object(value);
  if (typeof p.active !== 'boolean') throw new ApiError('Trạng thái sản phẩm không hợp lệ.');
  const imageUrl = text(p.imageUrl);
  return { id: text(p.id), name: text(p.name), price: number(p.price), stock: integer(p.stock), active: p.active,
    category: text(p.category), art: 'gift', imageUrl: /^(https?:\/\/|\/)/i.test(imageUrl) ? imageUrl : '',
    ...(p.variantCount == null ? {} : { variantCount: integer(p.variantCount) }) };
}
const statusMap: Record<string, OrderStatus> = { PENDING: 'pending', CONFIRMED: 'ready_to_ship', READY: 'ready_to_ship', SHIPPING: 'shipping', DELIVERED: 'completed', COMPLETED: 'completed', CANCELLED: 'cancelled', REFUNDED: 'refunded', DELIVERY_FAILED: 'delivery_failed', RETURNED: 'returned' };
export function mapOrder(value: unknown): Order {
  const o = object(value);
  const status = statusMap[text(o.status)];
  if (!status || !Array.isArray(o.items)) throw new ApiError('Trạng thái hoặc mặt hàng trong đơn không hợp lệ.');
  const createdAt = text(o.createdAt);
  if (!Number.isFinite(Date.parse(createdAt))) throw new ApiError('Thời gian đơn hàng không hợp lệ.');
  return { id: text(o.id), code: text(o.code), customer: text(o.customer), phone: text(o.phone), address: text(o.address), status, createdAt,
    shipping: number(o.shippingFee), shippingDiscount: number(o.shippingDiscount), discount: number(o.discount), subtotal: number(o.subtotal), total: number(o.total),
    items: o.items.map(value => { const i = object(value); return { productId: text(i.productId), name: text(i.name), price: number(i.price), quantity: integer(i.quantity), total: number(i.total) }; }) };
}
export function mapSummary(value: unknown): Summary {
  const s = object(value);
  return { revenue: number(s.revenue), totalOrders: integer(s.totalOrders), pending: integer(s.pending), ready: integer(s.ready), shipping: integer(s.shipping), lowStock: integer(s.lowStock) };
}
export function mapPage<T>(value: unknown, mapper: (value: unknown) => T): ApiPage<T> {
  const p = object(value);
  if (!Array.isArray(p.items)) throw new ApiError('Danh sách API không hợp lệ.');
  return { items: p.items.map(mapper), page: integer(p.page), pageSize: integer(p.pageSize), total: integer(p.totalItems) };
}
