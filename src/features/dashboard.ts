import { merchandiseTotal } from './model';
import type { Order, Product } from './model';
import { dateRange, type DateRange } from './dashboard-range';

export type RevenueDay = { date: string; revenue: number };
export type ActivityDay = RevenueDay & { orders: number };
export type DashboardStatus = { key: string; label: string; count: number };
export type BestSellingProduct = { id: string; name: string; sold: number; price: number | null; imageUrl?: string; art: Product['art']; available: boolean };
const dayMs = 86400000;
const vietnamOffset = 7 * 3600000;
const dayKey = (time: number) => new Date(time + vietnamOffset).toISOString().slice(0, 10);

export function dashboardData(orders: Order[], selection: 7 | 30 | DateRange, now = new Date()) {
  const range = typeof selection === 'number' ? dateRange(selection === 7 ? 'week' : 'month', now) : selection;
  const end = Date.parse(`${range.to}T00:00:00+07:00`) + dayMs;
  const start = Date.parse(`${range.from}T00:00:00+07:00`);
  const period = Math.round((end - start) / dayMs);
  const previousStart = start - period * dayMs;
  const days: RevenueDay[] = Array.from({ length: period }, (_, index) => ({ date: dayKey(start + index * dayMs), revenue: 0 }));
  const activityDays: ActivityDay[] = days.map(day => ({ ...day, orders: 0 }));
  const current: Order[] = [];
  let previousRevenue = 0;
  for (const order of orders) {
    const time = Date.parse(order.createdAt);
    if (time < previousStart || time >= end || !Number.isFinite(time)) continue;
    const revenue = (order.status === 'completed' || order.status === 'delivered') ? Math.max(0, (order.subtotal ?? merchandiseTotal(order)) - (order.discount ?? 0)) : 0;
    if (time < start) { previousRevenue += revenue; continue; }
    current.push(order);
    const index = Math.floor((time - start) / dayMs);
    days[index].revenue += revenue;
    activityDays[index].revenue += revenue; activityDays[index].orders++;
  }
  const revenue = days.reduce((sum, day) => sum + day.revenue, 0);
  return {
    days, activityDays, periodDays: period, currentOrders: current, revenue, total: current.length,
    statuses: [
      { key: 'pending', label: 'Chờ xác nhận', count: current.filter(order => order.status === 'pending').length },
      { key: 'ready_to_ship', label: 'Đang xử lý', count: current.filter(order => order.status === 'ready_to_ship').length },
      { key: 'shipping', label: 'Đang giao', count: current.filter(order => order.status === 'shipping').length },
      { key: 'completed', label: 'Hoàn thành', count: current.filter(order => (order.status === 'completed' || order.status === 'delivered')).length },
      { key: 'returned', label: 'Đã hủy / hoàn', count: current.filter(order => order.status === 'cancelled' || order.status === 'refunded' || order.status === 'returned').length },
    ] satisfies DashboardStatus[],
    shipping: current.filter(order => order.status === 'shipping').length,
    completed: current.filter(order => (order.status === 'completed' || order.status === 'delivered')).length,
    returned: current.filter(order => order.status === 'cancelled' || order.status === 'refunded' || order.status === 'returned').length,
    change: previousRevenue ? (revenue - previousRevenue) / previousRevenue * 100 : revenue ? null : 0,
  };
}

export function topSellingProducts(orders: Order[], products: Product[]): BestSellingProduct[] {
  const catalogue = new Map(products.map(product => [product.id, product]));
  const sales = new Map<string, { sold: number; name: string; latest: number }>();
  for (const order of orders) {
    if (order.status !== 'completed') continue;
    for (const item of order.items) {
      if (item.quantity <= 0) continue;
      const existing = sales.get(item.productId);
      const time = Date.parse(order.createdAt);
      sales.set(item.productId, { sold: (existing?.sold ?? 0) + item.quantity,
        name: existing && existing.latest > time ? existing.name : item.name,
        latest: Math.max(existing?.latest ?? -Infinity, time) });
    }
  }
  return [...sales.entries()].sort((a, b) => b[1].sold - a[1].sold || a[0].localeCompare(b[0])).slice(0, 5)
    .map(([id, sale]) => { const product = catalogue.get(id); return {
      id, sold: sale.sold, name: product?.name ?? sale.name, price: product?.price ?? null,
      imageUrl: product?.imageUrl, art: product?.art ?? 'gift', available: !!product,
    }; });
}
