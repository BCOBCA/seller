import React, { useEffect, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { Platform, Text } from 'react-native';
import { mapStoreCategories, mapStoreProfile, profileInput, storeImageInput, validateStoreProfile } from './store-profile';
import type { StoreBranchInput, StoreCategory, StoreProfile, StoreProfileInput, StoreVisibility } from './store-profile';
import { useSeller } from './store';
import { api } from '../services/api';

export function useStoreProfile(storeId: string, onEditingChange: (editing: boolean) => void) {
  const focused = useIsFocused();
  const { updateShopInfo } = useSeller();
  const [profile, setProfile] = useState<StoreProfile | null>(null);
  const [draft, setDraft] = useState<StoreProfileInput | null>(null);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState({ logoUrl: false, coverUrl: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const sending = useRef(false);
  const errorSummary = useRef<React.ElementRef<typeof Text>>(null);
  const dirty = !!draft && !!profile && JSON.stringify(draft) !== JSON.stringify(profileInput(profile));
  const blocked = busy || uploads.logoUrl || uploads.coverUrl;

  useEffect(() => {
    // Refresh shared branch/default addresses when returning from warehouse management.
    // Keep an in-progress general profile draft until the seller saves or cancels it.
    if (!focused || editing) return;
    let active = true;
    void Promise.all([api.get(`/seller/stores/${encodeURIComponent(storeId)}/profile`), api.get('/dealers/categories'), api.get('/dealers/regions')])
      .then(([value, categoryValues, regionValues]) => {
        const next = mapStoreProfile(value);
        if (next.id !== storeId || !Array.isArray(regionValues) || regionValues.some(item => typeof item !== 'string')) throw new Error('Thông tin cửa hàng không hợp lệ.');
        if (!active) return;
        setCategories(mapStoreCategories(categoryValues)); setRegions(regionValues); setProfile(next); setDraft(profileInput(next));
      }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Không tải được thông tin cửa hàng.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [storeId, retry, editing, focused]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    globalThis.addEventListener('beforeunload', warn);
    return () => globalThis.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => { if (error) errorSummary.current?.focus(); }, [error]);

  const setField = <K extends keyof StoreProfileInput>(key: K, value: StoreProfileInput[K]) => {
    setDraft(current => current && ({ ...current, [key]: value })); setNotice(''); setErrors(current => ({ ...current, [key]: '' }));
  };
  const edit = () => { setEditing(true); onEditingChange(true); setNotice(''); };
  const cancel = () => { if (profile) setDraft(profileInput(profile)); setEditing(false); onEditingChange(false); setErrors({}); setError(''); setNotice(''); };
  const reload = () => { setError(''); setLoading(true); setRetry(current => current + 1); };
  const save = async () => {
    if (!draft || sending.current || blocked) return;
    const invalid = validateStoreProfile(draft);
    setErrors(invalid); setNotice(''); setError('');
    if (Object.keys(invalid).length) { setError('Vui lòng kiểm tra các thông tin được đánh dấu bên dưới.'); return invalid.address || invalid.branchName || invalid.branchPhone ? 'branches' as const : 'general' as const; }
    sending.current = true; setBusy(true);
    try {
      const next = mapStoreProfile(await api.put(`/seller/stores/${encodeURIComponent(storeId)}/profile`, draft));
      if (next.id !== storeId) throw new Error('Thông tin cửa hàng không khớp.');
      setProfile(next); setDraft(profileInput(next)); setEditing(false); onEditingChange(false);
      const main = next.branches.find(branch => branch.isMain && branch.isActive) ?? next.branches.find(branch => branch.isActive);
      updateShopInfo({ id: next.id, name: next.name, phone: next.phone, address: main?.address ?? '' });
      setNotice('Đã lưu thông tin cửa hàng.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể lưu thay đổi.'); }
    finally { sending.current = false; setBusy(false); }
  };

  const saveSetting = async (key: keyof StoreVisibility, value: boolean) => {
    if (!profile || sending.current || blocked) return;
    const input = profileInput(profile);
    input.settings[key] = value;
    sending.current = true; setBusy(true); setError(''); setNotice('');
    setDraft(input);
    try {
      const next = mapStoreProfile(await api.put(`/seller/stores/${encodeURIComponent(storeId)}/profile`, input));
      if (next.id !== storeId) throw new Error('Thông tin cửa hàng không khớp.');
      setProfile(next); setDraft(profileInput(next));
    } catch (reason) {
      setDraft(profileInput(profile));
      setError(reason instanceof Error ? reason.message : 'Không thể lưu cài đặt. Vui lòng thử lại.');
    } finally { sending.current = false; setBusy(false); }
  };

  const persistBranch = async (path: string, input: object, create = false) => {
    if (!profile || sending.current || blocked || editing) return false;
    sending.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const body = { ...input, updatedAt: profile.updatedAt };
      const next = mapStoreProfile(await (create ? api.post(path, body) : api.put(path, body)));
      if (next.id !== storeId) throw new Error('Thông tin cửa hàng không khớp.');
      setProfile(next); setDraft(profileInput(next));
      const main = next.branches.find(branch => branch.isMain && branch.isActive);
      updateShopInfo({ id: next.id, name: next.name, phone: next.phone, address: main?.address ?? '' });
      return true;
    } catch (reason) { throw new Error(reason instanceof Error ? reason.message : 'Không thể lưu chi nhánh. Vui lòng thử lại.'); }
    finally { sending.current = false; setBusy(false); }
  };
  const saveBranch = (id: string | null, input: StoreBranchInput) => persistBranch(`/seller/stores/${encodeURIComponent(storeId)}/branches${id ? `/${encodeURIComponent(id)}` : ''}`, input, !id);
  const selectPickup = (branchId: string) => persistBranch(`/seller/stores/${encodeURIComponent(storeId)}/pickup-branch`, { branchId });
  const selectMain = (branchId: string) => persistBranch(`/seller/stores/${encodeURIComponent(storeId)}/main-branch`, { branchId });
  const selectReturn = (branchId: string) => persistBranch(`/seller/stores/${encodeURIComponent(storeId)}/return-branch`, { branchId });

  const saveImage = async (kind: 'logoUrl' | 'coverUrl', value: string) => {
    if (!profile || sending.current || blocked) return false;
    const input = storeImageInput(profile, kind, value);
    sending.current = true; setBusy(true); setNotice('');
    try {
      const next = mapStoreProfile(await api.put(`/seller/stores/${encodeURIComponent(storeId)}/profile`, input));
      if (next.id !== storeId) throw new Error('Thông tin cửa hàng không khớp.');
      setProfile(next);
      setDraft(current => current ? { ...current, [kind]: next[kind], updatedAt: next.updatedAt } : profileInput(next));
      setNotice(kind === 'logoUrl' ? 'Đã lưu ảnh đại diện cửa hàng.' : 'Đã lưu ảnh bìa cửa hàng.');
      return true;
    } finally { sending.current = false; setBusy(false); }
  };
  const setUploadBusy = (key: 'logoUrl' | 'coverUrl', value: boolean) => setUploads(current => ({ ...current, [key]: value }));
  const submitVerification = async (form: FormData) => {
    if (!profile || sending.current || blocked || editing) return false;
    sending.current = true; setBusy(true); setError(''); setNotice('');
    onEditingChange(true);
    try {
      const next = mapStoreProfile(await api.submitVerification(storeId, form));
      if (next.id !== storeId || !next.verification) throw new Error('Hồ sơ xác minh trả về không hợp lệ.');
      setProfile(next); setDraft(profileInput(next));
      setNotice('Đã gửi hồ sơ xác minh. Vui lòng chờ kết quả xét duyệt.');
      return true;
    } finally { sending.current = false; setBusy(false); onEditingChange(false); }
  };
  return { profile, draft, categories, regions, loading, editing, busy, errors, error, notice,
    errorSummary, dirty, blocked, setField, edit, cancel, reload, save, saveSetting, saveBranch, selectMain, selectPickup, selectReturn, saveImage, setUploadBusy, submitVerification, notify: setNotice };
}

export type StoreProfileState = ReturnType<typeof useStoreProfile>;
