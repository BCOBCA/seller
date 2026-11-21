import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { mapProduct } from '../services/mappers';
import type { Product } from './model';
import { buildCreateProductInput, emptyProductDraft, mapProductCreateOptions, validateProductDraft } from './product-create';
import type { ProductCreateDraft, ProductCreateOptions } from './product-create';

function requestUuid(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // This identifier deduplicates writes; it is not a credential or authorization token.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const value = Math.floor(Math.random() * 16); return (character === 'x' ? value : (value & 3) | 8).toString(16);
  });
}
export function useCreateProduct(storeId: string, onCreated: (storeId: string, product: Product) => void) {
  const [draft, setDraft] = useState(emptyProductDraft);
  const [options, setOptions] = useState<ProductCreateOptions | null>(null);
  const [optionsError, setOptionsError] = useState('');
  const [optionsRetry, setOptionsRetry] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState<Record<number, boolean>>({});
  const sending = useRef(false); const requestId = useRef<string | null>(null); const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    void api.get(`/seller/stores/${encodeURIComponent(storeId)}/product-options`).then(value => {
      const choices = mapProductCreateOptions(value); if (active) setOptions(choices);
    }).catch(reason => { if (active) setOptionsError(reason instanceof Error ? reason.message : 'Không tải được danh mục.'); });
    return () => { active = false; };
  }, [storeId, optionsRetry]);
  const uploading = Object.values(uploads).some(Boolean);
  const busy = saving || uploading;
  const setField = <K extends keyof ProductCreateDraft>(key: K, value: ProductCreateDraft[K]) => {
    if (busy) return;
    setDraft(current => ({ ...current, [key]: value }));
    requestId.current = null; setError(''); setErrors(current => ({ ...current, [key]: '' }));
  };
  const submit = async () => {
    if (sending.current || busy || !options || !options.supportsFreeText || (draft.hasVariants && !options.supportsVariants)) return false;
    const invalid = validateProductDraft(draft);
    if (!options.brands.some(item => item.id === draft.brandId)) invalid.brandId = 'Vui lòng chọn thương hiệu đang hoạt động.';
    if (!options.categories.some(item => item.id === draft.categoryId)) invalid.categoryId = 'Vui lòng chọn danh mục đang hoạt động.';
    setErrors(invalid); setError('');
    if (Object.keys(invalid).length) { setError('Vui lòng kiểm tra các mục được đánh dấu.'); return false; }
    sending.current = true; setSaving(true);
    try {
      requestId.current ??= requestUuid();
      const product = mapProduct(await api.createProduct(storeId, buildCreateProductInput(requestId.current, draft)));
      onCreated(storeId, product);
      return mounted.current;
    } catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'Không thể tạo sản phẩm. Vui lòng thử lại.'); return false; }
    finally { sending.current = false; if (mounted.current) setSaving(false); }
  };
  return { draft, options, optionsError, errors, error, saving, busy, setField, submit,
    setImageUrl: (index: number, value: string) => {
      if (sending.current) return;
      setDraft(current => ({ ...current, imageUrls: current.imageUrls.map((url, i) => i === index ? value : url) }));
      requestId.current = null; setError(''); setErrors(current => ({ ...current, imageUrls: '' }));
    },
    setImageUploading: (index: number, value: boolean) => setUploads(current => ({ ...current, [index]: value })),
    retryOptions: () => { setOptionsError(''); setOptionsRetry(value => value + 1); },
 };
}
export type CreateProductState = ReturnType<typeof useCreateProduct>;
