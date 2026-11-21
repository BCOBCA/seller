import { merchandiseTotal } from './model';
import type { Order } from './model';

export type RevenueDay = { date: string; revenue: number };
const dayMs = 86400000;
const vietnamOffset = 7 * 3600000;
const dayKey = (time: number) => new Date(time + vietnamOffset).toISOString().slice(0, 10);

export function dashboardData(orders: Order[], period: 7 | 30, now = new Date()) {
  const today = dayKey(now.getTime());
  const end = Date.parse(`${today}T00:00:00+07:00`) + dayMs;
  const start = end - period * dayMs;
  const previousStart = start - period * dayMs;
  const days: RevenueDay[] = Array.from({ length: period }, (_, index) => ({ date: dayKey(start + index * dayMs), revenue: 0 }));
  const current: Order[] = [];
  let previousRevenue = 0;
  for (const order of orders) {
    const time = Date.parse(order.createdAt);
    if (time < previousStart || time >= end || !Number.isFinite(time)) continue;
    const revenue = order.status === 'completed' ? Math.max(0, (order.subtotal ?? merchandiseTotal(order)) - (order.discount ?? 0)) : 0;
    if (time < start) { previousRevenue += revenue; continue; }
    current.push(order);
    days[Math.floor((time - start) / dayMs)].revenue += revenue;
  }
  const revenue = days.reduce((sum, day) => sum + day.revenue, 0);
  return {
    days, revenue, total: current.length,
    shipping: current.filter(order => order.status === 'shipping').length,
    completed: current.filter(order => order.status === 'completed').length,
    returned: current.filter(order => order.status === 'cancelled' || order.status === 'refunded').length,
    change: previousRevenue ? (revenue - previousRevenue) / previousRevenue * 100 : revenue ? null : 0,
  };
}
