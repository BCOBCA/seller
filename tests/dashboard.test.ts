import { describe, expect, it } from 'vitest';
import { dashboardData, topSellingProducts } from '../src/features/dashboard';
import type { Order } from '../src/features/model';

const order = (createdAt: string, status: Order['status'] = 'completed', subtotal = 200000): Order => ({
  id: createdAt, createdAt, status, subtotal, discount: 20000, total: subtotal + 10000,
  customer: 'An', phone: '', address: '', shipping: 30000,
  items: [{ productId: 'p1', name: 'Trà', quantity: 2, price: subtotal / 2 }],
});
const now = new Date('2026-11-13T05:00:00Z');

describe('seller overview periods', () => {
  it('uses Vietnam day boundaries and compares equal seven-day periods', () => {
    const data = dashboardData([
      order('2026-11-06T17:00:00Z'), order('2026-11-06T16:59:59Z'),
      order('2026-11-13T16:59:59Z', 'shipping'), order('2026-11-13T17:00:00Z'),
    ], 7, now);
    expect(data.total).toBe(2);
    expect(data.shipping).toBe(1);
    expect(data.completed).toBe(1);
    expect(data.revenue).toBe(180000);
    expect(data.change).toBe(0);
    expect(data.days).toHaveLength(7);
    expect(data.days[0]).toEqual({ date: '2026-11-07', revenue: 180000 });
    expect(data.days[6].date).toBe('2026-11-13');
  });
  it('excludes shipping, cancelled and refunded orders from revenue', () => {
    const data = dashboardData([order('2026-11-12T01:00:00Z'), order('2026-11-12T02:00:00Z', 'cancelled'), order('2026-11-12T03:00:00Z', 'refunded')], 7, now);
    expect(data.revenue).toBe(180000);
    expect(data.returned).toBe(2);
    expect(data.change).toBeNull();
  });
  it('returns zero values for an empty store and updates the selected period', () => {
    expect(dashboardData([], 7, now).revenue).toBe(0);
    expect(dashboardData([], 7, now).change).toBe(0);
    expect(dashboardData([order('2026-10-20T00:00:00Z')], 7, now).total).toBe(0);
    expect(dashboardData([order('2026-10-20T00:00:00Z')], 30, now).total).toBe(1);
  });
  it('falls back to merchandise lines when legacy orders omit subtotal', () => {
    const legacy = { ...order('2026-11-12T01:00:00Z'), subtotal: undefined, discount: undefined };
    expect(dashboardData([legacy], 7, now).revenue).toBe(200000);
  });
  it('adds order counts, exhaustive statuses and recent orders for the same selected period', () => {
    const data = dashboardData([
      order('2026-11-12T01:00:00Z', 'pending'), order('2026-11-12T02:00:00Z', 'ready_to_ship'),
      order('2026-11-12T03:00:00Z', 'shipping'), order('2026-11-12T04:00:00Z'),
      order('2026-11-12T05:00:00Z', 'cancelled'), order('2026-11-12T06:00:00Z', 'refunded'),
      order('2026-10-20T01:00:00Z'),
    ], 7, now);
    expect(data.activityDays.reduce((sum, day) => sum + day.orders, 0)).toBe(6);
    expect(data.activityDays.find(day => day.date === '2026-11-12')?.orders).toBe(6);
    expect(data.statuses.map(status => status.count)).toEqual([1, 1, 1, 1, 2]);
    expect(data.statuses.reduce((sum, status) => sum + status.count, 0)).toBe(data.total);
    expect(data.currentOrders).toHaveLength(6);
    expect(dashboardData([], 30, now).activityDays).toHaveLength(30);
  });
  it('ranks completed quantities, merges variants and excludes cancelled/refunded/shipping sales', () => {
    const completed = order('2026-11-12T01:00:00Z');
    const items = [{ productId: 'p2', name: 'Old name', quantity: 4, price: 5000 }, { productId: 'p1', name: 'Archived product', quantity: 3, price: 10000 }, { productId: 'p2', name: 'Variant name', quantity: 2, price: 6000 }];
    const top = topSellingProducts([{ ...completed, items }, { ...completed, status: 'shipping', items: [{ ...items[0], quantity: 100 }] }, { ...completed, status: 'refunded', items: [{ ...items[1], quantity: 100 }] }], [
      { id: 'p2', name: 'Current name', price: 15000, imageUrl: 'https://example.test/product.png', active: true, stock: 10, category: 'Test', art: 'gift' },
    ]);
    expect(top.map(product => [product.id, product.sold])).toEqual([['p2', 6], ['p1', 3]]);
    expect(top[0]).toMatchObject({ name: 'Current name', price: 15000, available: true });
    expect(top[1]).toMatchObject({ name: 'Archived product', price: null, available: false });
    expect(topSellingProducts([], [])).toEqual([]);
  });
});
