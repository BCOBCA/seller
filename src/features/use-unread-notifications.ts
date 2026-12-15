import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { mapPage } from '../services/mappers';
import { mapSellerNotification } from './notifications';
import { onNotificationsChanged } from './notification-events';

export async function loadUnreadNotifications(getPage: (page: number) => Promise<unknown>): Promise<boolean> {
  for (let page = 1; page <= 100; page++) {
    const result = mapPage(await getPage(page), mapSellerNotification);
    if (result.page !== page || result.pageSize < 1) throw new Error('Dữ liệu phân trang thông báo không hợp lệ.');
    const expected = Math.min(result.pageSize, Math.max(0, result.total - (page - 1) * result.pageSize));
    if (result.items.length !== expected) throw new Error('Danh sách thông báo chưa đầy đủ.');
    if (result.items.some(item => !item.readAt)) return true;
    if (page * result.pageSize >= result.total) return false;
  }
  throw new Error('Danh sách thông báo quá lớn.');
}

export function useUnreadNotifications(accountId?: string) {
  const [state, setState] = useState<{ accountId: string; unread: boolean }>();
  if (state && state.accountId !== accountId) setState(undefined);
  useEffect(() => {
    if (!accountId) return;
    let active = true, generation = 0;
    const refresh = async () => {
      const run = ++generation;
      try {
        const unread = await loadUnreadNotifications(page => api.get(`/notifications?page=${page}&pageSize=100`));
        if (active && run === generation) setState({ accountId, unread });
      } catch { /* Keep the previous indicator on temporary network errors. */ }
    };
    void refresh();
    const unsubscribe = onNotificationsChanged(() => { void refresh(); });
    return () => { active = false; unsubscribe(); };
  }, [accountId]);
  return !!accountId && state?.accountId === accountId && state.unread;
}
