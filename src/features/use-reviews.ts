import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../services/api';
import { mapReviewPage, type ReviewPage } from './reviews';
import { onNotificationsChanged } from './notification-events';

export function useReviews(storeId: string, query: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: ReviewPage; error?: string }>();
  useFocusEffect(useCallback(() => { setAttempt(value => value + 1); }, []));
  useEffect(() => onNotificationsChanged(() => setAttempt(value => value + 1)), []);
  const key = `${storeId}/${query}/${attempt}`;
  useEffect(() => {
    if (!storeId) return;
    let active = true;
    void api.get(`/seller/stores/${encodeURIComponent(storeId)}/reviews?${query}`)
      .then(mapReviewPage).then(data => { if (active) setResult({ key, data }); })
      .catch(reason => { if (active) setResult({ key, error: reason instanceof Error ? reason.message : 'Không tải được đánh giá.' }); });
    return () => { active = false; };
  }, [storeId, key, query]);
  const current = result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !current && !!storeId, reload: () => setAttempt(value => value + 1) };
}
