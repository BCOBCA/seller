import { describe, expect, it } from 'vitest';
import { dashboardData } from '../src/features/dashboard';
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
});
