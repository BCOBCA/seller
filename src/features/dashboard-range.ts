export type DateRange = { from: string; to: string };
export type Preset = 'today' | 'week' | 'month' | 'thisMonth' | 'custom';
export const presetLabels: Record<Preset, string> = { today: 'Hôm nay', week: '7 ngày qua', month: '30 ngày qua', thisMonth: 'Tháng này', custom: 'Tùy chọn' };

export function vietnamToday(now = new Date()) { return new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 10); }
export function addDays(date: string, count: number) { return new Date(Date.parse(`${date}T00:00:00Z`) + count * 86400000).toISOString().slice(0, 10); }
export function dateRange(preset: Preset, now = new Date()): DateRange {
  const to = vietnamToday(now);
  return { from: preset === 'week' ? addDays(to, -6) : preset === 'month' ? addDays(to, -29) : preset === 'thisMonth' ? `${to.slice(0, 7)}-01` : to, to };
}
export function validateRange(from: string, to: string, today = vietnamToday()) {
  const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  if (!valid(from) || !valid(to)) return 'Ngày không hợp lệ. Vui lòng chọn lại.';
  if (from > to) return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  if (from < '2000-01-01' || to > today) return 'Chọn ngày từ năm 2000 đến hôm nay.';
  if ((Date.parse(to) - Date.parse(from)) / 86400000 >= 93) return 'Khoảng thời gian tối đa 93 ngày.';
  return '';
}
export function formatDate(date: string) { const [year, month, day] = date.slice(0, 10).split('-'); return `${day}/${month}/${year}`; }
