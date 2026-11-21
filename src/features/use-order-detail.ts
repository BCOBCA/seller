import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { mapOrderDetail } from './order-detail';
import type { OrderDetail } from './order-detail';
import { onNotificationsChanged } from './notification-events';

export function useOrderDetail(storeId: string, id: string) {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => onNotificationsChanged(() => setAttempt(value => value + 1)), []);
  const [result, setResult] = useState<{ key: string; order?: OrderDetail; error?: string; status?: number }>();
  const key = `${storeId}/${id}/${attempt}`;
  useEffect(() => {
    if (!storeId || !id) return;
    let active = true;
    void api.get(`/seller/stores/${encodeURIComponent(storeId)}/orders/${encodeURIComponent(id)}`).then(value => {
      const order = mapOrderDetail(value);
      if (order.id !== id) throw new ApiError('Đơn hàng trả về không khớp yêu cầu.');
      if (active) setResult({ key, order });
    }).catch(reason => { if (active) setResult({ key, error: reason instanceof Error ? reason.message : 'Không tải được đơn hàng.', status: reason instanceof ApiError ? reason.status : 0 }); });
    return () => { active = false; };
  }, [storeId, id, key]);
  const current = result?.key === key ? result : undefined;
  return { ...current, loading: !current && !!storeId && !!id, retry: () => setAttempt(value => value + 1) };
}
