import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { mapProductDetail } from './product-detail';
import type { ProductDetail } from './product-detail';

export function useProductDetail(storeId: string, id: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; product?: ProductDetail; error?: string; status?: number }>();
  const key = `${storeId}/${id}/${attempt}`;
  useEffect(() => {
    if (!storeId || !id) return;
    let active = true;
    void api.get(`/seller/stores/${encodeURIComponent(storeId)}/products/${encodeURIComponent(id)}`).then(value => {
      const product = mapProductDetail(value);
      if (product.id !== id) throw new ApiError('Sản phẩm trả về không khớp yêu cầu.');
      if (active) setResult({ key, product });
    }).catch(reason => { if (active) setResult({ key, error: reason instanceof Error ? reason.message : 'Không tải được sản phẩm.', status: reason instanceof ApiError ? reason.status : 0 }); });
    return () => { active = false; };
  }, [storeId, id, key]);
  const current = result?.key === key ? result : undefined;
  return { ...current, loading: !current && !!storeId && !!id, retry: () => setAttempt(value => value + 1),
    accept: (product: ProductDetail) => { if (product.id === id) setResult({ key, product }); } };
}
