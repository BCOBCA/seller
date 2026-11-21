import type { OrderStatus } from './model';

export async function updateOrderStatus(client: { put: (path: string, input: unknown) => Promise<unknown> }, storeId: string, id: string, status: OrderStatus, reason?: string) {
  const target = status === 'ready_to_ship' ? 'CONFIRMED' : status === 'cancelled' ? 'CANCELLED' : null;
  if (!storeId || !id || !target) throw new Error('Không thể cập nhật trạng thái đơn hàng này.');
  const trimmed = reason?.trim();
  if (status === 'cancelled' && (!trimmed || trimmed.length > 500)) throw new Error('Vui lòng nhập lý do hủy đơn từ 1 đến 500 ký tự.');
  return client.put(`/seller/stores/${encodeURIComponent(storeId)}/orders/${encodeURIComponent(id)}/status`, { status: target, ...(status === 'cancelled' ? { reason: trimmed } : {}) });
}
