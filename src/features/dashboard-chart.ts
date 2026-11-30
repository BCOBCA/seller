export type { ActivityDay as Day, DashboardStatus as OrderStatus } from './dashboard';
export const statusColors: Record<string, string> = { pending: '#DADBE2', ready_to_ship: '#347DF5', shipping: '#FFAD1F', delivered: '#56BDB5', completed: '#53C77C', returned: '#F21D2F' };
export const number = (value: number, digits = 0) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(value);
export function formatDate(date: string) { const [year, month, day] = date.slice(0, 10).split('-'); return `${day}/${month}/${year}`; }
export function compact(value: number) { return value >= 1e9 ? `${number(value / 1e9, 1)} tỷ` : value >= 1e6 ? `${number(value / 1e6, 1)}M` : value >= 1e3 ? `${number(value / 1e3, 1)}k` : number(value); }
export function niceCeiling(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find(step => step * power >= value) ?? 10) * power;
}
export function smoothLine(points: { x: number; y: number }[]) {
  return points.map((p, i) => i === 0 ? `M ${p.x} ${p.y}` : `C ${(points[i - 1].x + p.x) / 2} ${points[i - 1].y} ${(points[i - 1].x + p.x) / 2} ${p.y} ${p.x} ${p.y}`).join(' ');
}
