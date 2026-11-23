import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Square } from 'lucide-react-native';
import { Button, Chips, Field, Page, ProductPicture, SearchField } from '../components/ui';
import { SellerVoucherCard } from '../components/vouchers/SellerVoucherCard';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { useVoucherResource } from '../features/use-vouchers';
import { readVoucher, readVoucherDetail, validateVoucher, voucherDraft, type SellerVoucher, type VoucherDraft } from '../features/vouchers';
import { api } from '../services/api';
import { colors, money, ui } from '../theme';

export default function VoucherFormScreen() {
  const { shop, user } = useSeller();
  const params = useLocalSearchParams<{ edit?: string | string[]; copy?: string | string[] }>();
  const edit = queryValue(params.edit), copy = queryValue(params.copy);
  return <LoadVoucherForm key={`${user?.id}/${shop.id}/${edit}/${copy}`} storeId={shop.id} edit={edit} copy={copy} />;
}
function LoadVoucherForm({ storeId, edit, copy }: { storeId: string; edit: string; copy: string }) {
  const id = edit || copy;
  const state = useVoucherResource(storeId && id ? `/seller/stores/${encodeURIComponent(storeId)}/vouchers/${encodeURIComponent(id)}` : null, readVoucherDetail);
  if (id && !state.data) return <Page title="Thông tin voucher" back action={<View />}><ActivityIndicator color={colors.primary} />{!!state.error && <><Text style={ui.error}>{state.error}</Text><Button title="Thử lại" onPress={state.reload} /></>}</Page>;
  if (edit && !state.data?.voucher.canEdit) return <Page title="Chỉnh sửa voucher" back action={<View />}><Text style={ui.error}>Voucher đã bắt đầu, kết thúc hoặc có người nhận. Hãy sao chép để tạo chương trình mới.</Text></Page>;
  return <VoucherForm storeId={storeId} edit={edit} copy={copy} initial={state.data?.voucher} />;
}
function VoucherForm({ storeId, edit, copy, initial }: { storeId: string; edit: string; copy: string; initial?: SellerVoucher }) {
  const router = useRouter(), { products } = useSeller();
  const [draft, setDraft] = useState(() => voucherDraft(initial, !!copy));
  const [openedAt] = useState(() => Date.now());
  const [errors, setErrors] = useState<Partial<Record<keyof VoucherDraft, string>>>({});
  const [search, setSearch] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const active = useRef(true), pending = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const update = <K extends keyof VoucherDraft>(key: K, value: VoucherDraft[K]) => { setDraft(current => ({ ...current, [key]: value })); setErrors(current => ({ ...current, [key]: undefined })); };
  const textField = (key: 'name' | 'code' | 'description' | 'discountValue' | 'maxDiscount' | 'minOrderAmount' | 'usageLimit' | 'perUserLimit' | 'startsAt' | 'expiresAt', label: string, hint?: string) => <View key={key} style={{ gap: 4 }}><Field compact label={label} value={draft[key]} onChangeText={value => update(key, value)} hint={hint} editable={!busy} multiline={key === 'description'} keyboardType={['discountValue', 'maxDiscount', 'minOrderAmount', 'usageLimit', 'perUserLimit'].includes(key) ? 'numeric' : 'default'} autoCapitalize={key === 'code' ? 'characters' : 'none'} />{!!errors[key] && <Text accessibilityRole="alert" style={ui.error}>{errors[key]}</Text>}</View>;
  const submit = async () => {
    if (pending.current) return;
    const checked = validateVoucher(draft); setErrors(checked.errors); setError('');
    if (Object.keys(checked.errors).length) return;
    pending.current = true; setBusy(true);
    try {
      const prefix = `/seller/stores/${encodeURIComponent(storeId)}/vouchers`;
      const result = edit ? await api.put(`${prefix}/${encodeURIComponent(edit)}`, checked.input) : await api.post(copy ? `${prefix}/${encodeURIComponent(copy)}/duplicate` : prefix, checked.input);
      readVoucher(result);
      if (active.current) router.replace('/vouchers');
    } catch (e) { if (active.current) setError(e instanceof Error ? e.message : 'Không lưu được voucher.'); }
    finally { pending.current = false; if (active.current) setBusy(false); }
  };
  const previewInput = validateVoucher(draft, openedAt).input;
  const preview: SellerVoucher = { id: '', storeId, storeName: '', code: draft.code, name: draft.name, description: draft.description,
    discountType: draft.discountType, discountValue: Number.isFinite(previewInput.discountValue) ? previewInput.discountValue : 0,
    maxDiscount: Number.isFinite(previewInput.maxDiscount) ? previewInput.maxDiscount : null, minOrderAmount: Number.isFinite(previewInput.minOrderAmount) ? previewInput.minOrderAmount : 0,
    usageLimit: Number.isFinite(previewInput.usageLimit) ? previewInput.usageLimit : 0, perUserLimit: 1, usedCount: 0, claimedCount: 0,
    startsAt: previewInput.startsAt, expiresAt: previewInput.expiresAt, status: Date.parse(previewInput.expiresAt) <= openedAt ? 'EXPIRED' : Date.parse(previewInput.startsAt) <= openedAt ? 'ACTIVE' : 'UPCOMING', productIds: previewInput.productIds, canEdit: true, createdAt: '', updatedAt: '', disabledReason: null };
  const matches = products.filter(product => product.active && product.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <Page title={edit ? 'Chỉnh sửa voucher' : copy ? 'Sao chép voucher' : 'Tạo voucher'} subtitle="Xuất bản ngay cho khách hàng của shop, không cần chờ duyệt" maxWidth={900} compact back action={<View />}>
    <Text style={ui.title}>Thông tin chương trình</Text>
    {textField('name', 'Tên chương trình *')}{textField('code', 'Mã voucher *', 'Mã duy nhất, 3–50 chữ/số, dấu - hoặc _.')}{textField('description', 'Mô tả ngắn')}
    <Text style={ui.title}>Giá trị và giới hạn</Text>
    <View style={{ height: 44 }}><Chips compact options={[{ key: 'FIXED', label: 'Giảm số tiền' }, { key: 'PERCENT', label: 'Giảm phần trăm' }]} value={draft.discountType} onChange={value => update('discountType', value)} /></View>
    {textField('discountValue', draft.discountType === 'PERCENT' ? 'Tỷ lệ giảm (%) *' : 'Số tiền giảm (đ) *')}
    {textField('maxDiscount', draft.discountType === 'PERCENT' ? 'Giảm tối đa (đ) *' : 'Giảm tối đa (đ, không bắt buộc)')}
    {textField('minOrderAmount', 'Đơn hàng tối thiểu (đ) *')}{textField('usageLimit', 'Tổng lượt sử dụng *')}{textField('perUserLimit', 'Số lượt tối đa mỗi người *')}
    <Text style={ui.title}>Phạm vi áp dụng</Text>
    <View style={{ height: 44 }}><Chips compact options={[{ key: 'all', label: 'Toàn shop' }, { key: 'selected', label: 'Sản phẩm được chọn' }]} value={draft.selectedProducts ? 'selected' : 'all'} onChange={value => update('selectedProducts', value === 'selected')} /></View>
    {draft.selectedProducts && <View style={{ gap: 10 }}>
      <SearchField value={search} onChangeText={setSearch} placeholder="Tìm sản phẩm đang bán trong shop" />
      <Text style={ui.small}>Đã chọn {draft.productIds.length}/100 sản phẩm</Text>
      {!!errors.productIds && <Text accessibilityRole="alert" style={ui.error}>{errors.productIds}</Text>}
      {!matches.length && <Text style={ui.small}>Không có sản phẩm phù hợp.</Text>}
      {matches.map(product => { const checked = draft.productIds.includes(product.id); return <Pressable key={product.id} accessibilityRole="checkbox" accessibilityLabel={product.name} accessibilityState={{ checked }} disabled={busy} onPress={() => update('productIds', checked ? draft.productIds.filter(id => id !== product.id) : [...draft.productIds, product.id])} style={[ui.row, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }]}>
        {checked ? <Check size={20} color={colors.primary} /> : <Square size={20} color={colors.muted} />}<ProductPicture art={product.art} imageUrl={product.imageUrl} size={44} />
        <View style={{ flex: 1 }}><Text style={ui.body}>{product.name}</Text><Text style={ui.small}>{money(product.price)}</Text></View>
      </Pressable>; })}
    </View>}
    <Text style={ui.title}>Thời gian sử dụng</Text>
    {textField('startsAt', 'Bắt đầu *', 'Giờ Việt Nam, ví dụ: 2026-12-01 09:00')}{textField('expiresAt', 'Kết thúc *', 'Định dạng YYYY-MM-DD HH:mm, giờ Việt Nam (UTC+7).')}
    <Text style={ui.title}>Xem trước voucher</Text><SellerVoucherCard voucher={preview} />
    <Text style={ui.small}>Khách nhận voucher vào ví và chọn khi thanh toán. Shop chịu chi phí giảm trên sản phẩm đủ điều kiện của mình.</Text>
    {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    <View style={[ui.row, { flexWrap: 'wrap' }]}><Button secondary title="Hủy" disabled={busy} onPress={() => router.back()} /><Button title={busy ? 'Đang lưu...' : edit ? 'Lưu thay đổi' : 'Tạo và xuất bản'} disabled={busy} onPress={() => void submit()} /></View>
  </Page>;
}
