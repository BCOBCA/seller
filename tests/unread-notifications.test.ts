import { expect, it, vi } from 'vitest';
import { loadUnreadNotifications } from '../src/features/use-unread-notifications';

vi.mock('../src/services/api', () => ({ api: { get: vi.fn() } }));
const item = (id: string, read = false) => ({ id, title: 'Đơn hàng mới', body: 'Chờ xác nhận', readAt: read ? '2026-11-21T02:00:00Z' : null, createdAt: '2026-11-21T01:00:00Z' });
const page = (items: unknown[], current: number, total: number, pageSize = 1) => ({ items, page: current, pageSize, totalItems: total });

it('shows the indicator immediately when an unread notification is found', async () => {
  const get = vi.fn().mockResolvedValue(page([item('new')], 1, 200));
  expect(await loadUnreadNotifications(get)).toBe(true);
  expect(get).toHaveBeenCalledOnce();
});
it('finds older unread notifications beyond the first page', async () => {
  const get = vi.fn().mockResolvedValueOnce(page([item('recent', true)], 1, 2)).mockResolvedValueOnce(page([item('old')], 2, 2));
  expect(await loadUnreadNotifications(get)).toBe(true);
  expect(get.mock.calls).toEqual([[1], [2]]);
});
it('clears the indicator only after checking all pages are read', async () => {
  const get = vi.fn().mockResolvedValueOnce(page([item('one', true)], 1, 2)).mockResolvedValueOnce(page([item('two', true)], 2, 2));
  expect(await loadUnreadNotifications(get)).toBe(false);
});
it('handles an empty inbox', async () => {
  expect(await loadUnreadNotifications(async () => page([], 1, 0, 100))).toBe(false);
});
it('does not treat failed or incomplete responses as an empty/read inbox', async () => {
  await expect(loadUnreadNotifications(async () => { throw new Error('offline'); })).rejects.toThrow('offline');
  await expect(loadUnreadNotifications(async () => page([], 1, 2))).rejects.toThrow();
  await expect(loadUnreadNotifications(async () => page([], 1, 50, 100))).rejects.toThrow();
  await expect(loadUnreadNotifications(async () => page([item('one')], 2, 2))).rejects.toThrow();
});
