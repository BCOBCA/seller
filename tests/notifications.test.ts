import { describe, expect, it, vi } from 'vitest';
import { filterSellerNotifications, mapSellerNotification, sellerNotificationCategory, sellerNotificationCounts, sellerNotificationTarget, markSellerNotificationsRead } from '../src/features/notifications';

describe('seller header notifications', () => {
  const item = { id: 'n1', title: 'Đơn hàng mới', body: 'Bạn có đơn hàng cần kiểm tra.', readAt: null, createdAt: '2026-11-13T01:00:00Z' };
  it('keeps the actual unread state and text from the account notification', () => {
    expect(mapSellerNotification(item)).toEqual(item);
    expect(mapSellerNotification({ ...item, readAt: '2026-11-13T02:00:00Z' }).readAt).not.toBeNull();
  });
  it.each([null, {}, { ...item, title: 5 }, { ...item, readAt: 'invalid' }, { ...item, createdAt: 'invalid' }])('rejects malformed notification responses', value => {
    expect(() => mapSellerNotification(value)).toThrow();
  });
  it('preserves target metadata and never classifies notifications from message text', () => {
    const order = mapSellerNotification({ ...item, targetType: 'Order', targetId: 'order-1' });
    expect(sellerNotificationCategory(order)).toBe('orders');
    expect(sellerNotificationTarget(order)).toEqual({ pathname: '/order/[id]', params: { id: 'order-1' } });
    expect(sellerNotificationCategory(item)).toBe('system');
    expect(sellerNotificationTarget(item)).toBeNull();
    expect(sellerNotificationCategory({ ...item, targetType: 'Store' })).toBe('store');
    expect(sellerNotificationCategory({ ...item, targetType: 'Product' })).toBe('products');
    expect(sellerNotificationCategory({ ...item, targetType: 'StoreReview' })).toBe('products');
    expect(sellerNotificationTarget({ ...item, targetType: 'StoreReview', targetId: 'shop-1' })).toEqual({ pathname: '/reviews', params: { storeId: 'shop-1' } });
  });
  it('combines category and read filters, sorts and counts real records', () => {
    const records = [{ ...item, id: 'one', targetType: 'Order' }, { ...item, id: 'two', targetType: 'Order', readAt: item.createdAt, createdAt: '2026-11-14T01:00:00Z' }, { ...item, id: 'three', targetType: 'Store' }];
    expect(sellerNotificationCounts(records)).toEqual({ all: 2, orders: 1, store: 1, products: 0, system: 0 });
    expect(filterSellerNotifications(records, 'orders', 'read', 'newest').map(value => value.id)).toEqual(['two']);
    expect(filterSellerNotifications(records, 'orders', 'all', 'oldest').map(value => value.id)).toEqual(['one', 'two']);
  });
  it('marks only unread notifications with bounded concurrency and surfaces partial failures', async () => {
    let active = 0, maximum = 0;
    const mark = vi.fn(async () => { active++; maximum = Math.max(maximum, active); await Promise.resolve(); active--; });
    await markSellerNotificationsRead([...Array.from({ length: 12 }, (_, i) => ({ ...item, id: String(i) })), { ...item, id: 'read', readAt: item.createdAt }], mark);
    expect(mark).toHaveBeenCalledTimes(12); expect(maximum).toBeLessThanOrEqual(5);
    await expect(markSellerNotificationsRead([item], async () => { throw new Error('offline'); })).rejects.toThrow('offline');
  });
});
