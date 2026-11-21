export type SellerNotification = { id: string; title: string; body: string; readAt: string | null; createdAt: string; targetType?: string; targetId?: string | null };
export type SellerNotificationCategory = 'all' | 'orders' | 'store' | 'products' | 'system';
export type SellerNotificationStatus = 'all' | 'unread' | 'read';
export type SellerNotificationSort = 'newest' | 'oldest';

export function mapSellerNotification(value: unknown): SellerNotification {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Dữ liệu thông báo không hợp lệ.');
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.title !== 'string' || typeof item.body !== 'string'
    || typeof item.createdAt !== 'string' || !Number.isFinite(Date.parse(item.createdAt))
    || (item.readAt !== null && (typeof item.readAt !== 'string' || !Number.isFinite(Date.parse(item.readAt))))
    || (item.targetType !== undefined && typeof item.targetType !== 'string')
    || (item.targetId != null && typeof item.targetId !== 'string')) throw new Error('Dữ liệu thông báo không hợp lệ.');
  return { id: item.id, title: item.title, body: item.body, createdAt: item.createdAt, readAt: item.readAt,
    ...(typeof item.targetType === 'string' ? { targetType: item.targetType } : {}),
    ...(item.targetId === null || typeof item.targetId === 'string' ? { targetId: item.targetId } : {}) };
}

export function sellerNotificationCategory(item: SellerNotification): Exclude<SellerNotificationCategory, 'all'> {
  const target = item.targetType?.toLowerCase();
  if (target === 'order' || target === 'shipment') return 'orders';
  if (target === 'store' || target === 'sellerverification') return 'store';
  if (target === 'product' || target === 'productvariant' || target === 'storereview') return 'products';
  return 'system';
}

export function sellerNotificationCounts(items: SellerNotification[]) {
  const counts = { all: 0, orders: 0, store: 0, products: 0, system: 0 };
  for (const item of items) if (!item.readAt) { counts.all++; counts[sellerNotificationCategory(item)]++; }
  return counts;
}

export function filterSellerNotifications(items: SellerNotification[], category: SellerNotificationCategory, status: SellerNotificationStatus, sort: SellerNotificationSort) {
  return items.filter(item => (category === 'all' || sellerNotificationCategory(item) === category) && (status === 'all' || (status === 'read') === !!item.readAt))
    .sort((a, b) => (sort === 'newest' ? -1 : 1) * (Date.parse(a.createdAt) - Date.parse(b.createdAt)) || a.id.localeCompare(b.id));
}

export function sellerNotificationTarget(item: SellerNotification) {
  const type = item.targetType?.toLowerCase();
  if (type === 'storereview' && item.targetId) return { pathname: '/reviews' as const, params: { storeId: item.targetId } };
  if (type === 'order' && item.targetId) return { pathname: '/order/[id]' as const, params: { id: item.targetId } };
  if (type === 'product' && item.targetId) return { pathname: '/product/[id]' as const, params: { id: item.targetId } };
  if (type === 'store') return { pathname: '/store' as const };
  return null;
}

export async function markSellerNotificationsRead(items: SellerNotification[], mark: (id: string) => Promise<unknown>) {
  const unread = items.filter(item => !item.readAt);
  for (let index = 0; index < unread.length; index += 5) {
    const results = await Promise.allSettled(unread.slice(index, index + 5).map(item => mark(item.id)));
    const failed = results.find(result => result.status === 'rejected');
    if (failed?.status === 'rejected') throw failed.reason;
  }
}
