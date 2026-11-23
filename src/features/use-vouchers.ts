import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../services/api';

export function useVoucherResource<T>(path: string | null, parse: (value: unknown) => T) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();
  useFocusEffect(useCallback(() => { setAttempt(value => value + 1); }, []));
  const key = `${path}/${attempt}`;
  useEffect(() => {
    if (!path) return;
    let active = true;
    void api.get(path).then(parse).then(data => { if (active) setResult({ key, data }); })
      .catch(error => { if (active) setResult({ key, error: error instanceof Error ? error.message : 'Không tải được voucher.' }); });
    return () => { active = false; };
  }, [path, key, parse]);
  const current = result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !!path && !current, reload: () => setAttempt(value => value + 1) };
}
