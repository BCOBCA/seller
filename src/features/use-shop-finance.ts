import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../services/api';

export function useShopFinance<T>(storeId: string, path: string, decode: (value: unknown) => T) {
  const [revision,setRevision] = useState(0);
  const key = `${storeId}/${path}/${revision}`;
  const [result,setResult] = useState<{ key: string; data?: T; error?: string }>();
  const retry = useCallback(() => setRevision(value => value+1), []);
  useFocusEffect(useCallback(() => { retry(); const timer = setInterval(retry,30000); return () => clearInterval(timer); },[retry]));
  useEffect(() => {
    if (!storeId) return;
    let active = true;
    api.get(`/seller/stores/${encodeURIComponent(storeId)}/${path}`).then(decode).then(data => { if (active) setResult({ key,data }); })
      .catch(error => { if (active) setResult({ key,error: error instanceof Error ? error.message : 'Không tải được dữ liệu.' }); });
    return () => { active = false; };
  },[storeId,path,decode,key]);
  return { data: result?.key === key ? result.data : undefined, error: result?.key === key ? result.error : undefined, loading: !!storeId && result?.key !== key, retry };
}
