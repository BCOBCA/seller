import { expect, it } from 'vitest';
import { dateRange, validateRange } from '../src/features/dashboard-range';
import { dashboardData } from '../src/features/dashboard';
import type { Order } from '../src/features/model';

it('builds inclusive presets using Vietnam calendar dates', () => {
  const now = new Date('2026-11-30T18:00:00Z');
  expect(dateRange('today', now)).toEqual({ from: '2026-12-01', to: '2026-12-01' });
  expect(dateRange('week', now)).toEqual({ from: '2026-11-25', to: '2026-12-01' });
  expect(dateRange('thisMonth', now)).toEqual(dateRange('today', now));
});

it('rejects impossible, reversed, future and excessive ranges', () => {
  for (const [from, to] of [['2026-02-30', '2026-03-01'], ['2026-11-02', '2026-11-01'], ['2026-11-26', '2026-11-27'], ['2026-01-01', '2026-11-26']]) {
    expect(validateRange(from, to, '2026-11-26')).not.toBe('');
  }
  expect(validateRange('2026-11-01', '2026-11-26', '2026-11-26')).toBe('');
});

it('filters custom dates at Vietnam midnight and compares an equal preceding period', () => {
  const order = (id: string, createdAt: string, subtotal: number) => ({ id, createdAt, subtotal, status: 'completed', items: [] }) as unknown as Order;
  const data = dashboardData([
    order('previous', '2026-11-24T16:59:59Z', 100),
    order('start', '2026-11-24T17:00:00Z', 200),
    order('end', '2026-11-26T16:59:59Z', 100),
    order('outside', '2026-11-26T17:00:00Z', 999),
  ], { from: '2026-11-25', to: '2026-11-26' });
  expect(data.periodDays).toBe(2);
  expect(data.currentOrders.map(order => order.id)).toEqual(['start', 'end']);
  expect(data.revenue).toBe(300);
  expect(data.change).toBe(200);
  expect(data.activityDays.map(day => day.orders)).toEqual([1, 1]);
});
