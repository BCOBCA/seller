import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import type { TextInputProps } from 'react-native';
import { Trash2, X } from 'lucide-react-native';
import { Button, Field } from './ui';
import { StoreChoicePicker } from './store/StoreChoicePicker';
import { StoreImageField } from './store/StoreImageField';
import { api } from '../services/api';
import { ApiError } from '../services/client';
import { mapProductDetail } from '../features/product-detail';
import type { ProductDetail } from '../features/product-detail';
import { buildProductSectionInput, productEditDraft, productEditTitles, validateProductSection } from '../features/product-section-edit';
import type { ProductEditDraft, ProductEditSection } from '../features/product-section-edit';
import { categoryChoices, mapProductCreateOptions } from '../features/product-create';
import type { ProductChoice } from '../features/product-create';
import { colors, ui } from '../theme';

type TextKey = 'name' | 'description' | 'specificationText' | 'shippingWeightGrams' | 'shippingLengthCm' | 'shippingWidthCm' | 'shippingHeightCm';
export function ProductSectionEditor({ section, product, storeId, onClose, onSaved, onReload }: { section: ProductEditSection; product: ProductDetail; storeId: string; onClose: () => void; onSaved: (product: ProductDetail) => void; onReload: () => void }) {
  const { width } = useWindowDimensions();
  const [draft, setDraft] = useState(() => productEditDraft(product));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState(''); const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false); const [uploads, setUploads] = useState<Record<number, boolean>>({});
  const [categories, setCategories] = useState<ProductChoice[] | null>(null); const [catalogError, setCatalogError] = useState(''); const [catalogRetry, setCatalogRetry] = useState(0);
  const mounted = useRef(true); const sending = useRef(false);
  const nextVariant = useRef(0);
  const busy = saving || Object.values(uploads).some(Boolean);
  const canRemoveVariant = (id: string) => !busy && draft.variants.length > 1 && (product.variants.find(v => v.id === id)?.reserved ?? 0) === 0;
  const close = () => { if (!busy && !sending.current) onClose(); };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (section !== 'basic') return;
    let active = true;
    void api.get(`/seller/stores/${encodeURIComponent(storeId)}/product-options`).then(value => {
      const list = mapProductCreateOptions(value).categories;
      if (!list.some(row => row.id === product.categoryId)) list.push({ id: product.categoryId, name: `${product.category} (hiện tại)`, parentId: null });
      if (active) setCategories(categoryChoices(list));
    }).catch(reason => { if (active) setCatalogError(reason instanceof Error ? reason.message : 'Không tải được danh mục.'); });
    return () => { active = false; };
  }, [section, storeId, product.categoryId, product.category, catalogRetry]);
  const setField = <K extends keyof ProductEditDraft>(key: K, value: ProductEditDraft[K]) => {
    if (busy) return;
    setDraft(current => ({ ...current, [key]: value })); setErrors({}); setError('');
  };
  const field = (key: TextKey, label: string, props: TextInputProps = {}) => <View style={{ gap: 6 }}><Field label={label} value={draft[key]} onChangeText={value => setField(key, value)} editable={!busy} autoGrow={!!props.multiline} aria-invalid={!!errors[key]} {...props} />{!!errors[key] && <Text accessibilityRole="alert" style={ui.error}>{errors[key]}</Text>}</View>;
  const variantField = (index: number, key: 'name' | 'price' | 'salePrice' | 'stock', label: string) => <View style={[{ minWidth: 0, gap: 6 }, key !== 'stock' && { flexGrow: 1, flexShrink: 1, flexBasis: key === 'name' ? 280 : 160 }]}>
    <Field label={label} value={draft.variants[index][key]} onChangeText={value => setField('variants', draft.variants.map((row, i) => i === index ? { ...row, [key]: value } : row))} editable={!busy} keyboardType={key === 'name' ? 'default' : 'number-pad'} maxLength={key === 'name' ? 150 : 16} />
    {!!errors[`variants.${index}.${key}`] && <Text accessibilityRole="alert" style={ui.error}>{errors[`variants.${index}.${key}`]}</Text>}
  </View>;
  const save = async () => {
    if (busy || sending.current || section === 'basic' && !categories) return;
    const invalid = validateProductSection(section, draft, product); setErrors(invalid); setError('');
    if (Object.keys(invalid).length) { setError('Vui lòng kiểm tra các mục được đánh dấu.'); return; }
    sending.current = true; setSaving(true);
    try {
      const value = await api.put(`/seller/stores/${encodeURIComponent(storeId)}/products/${encodeURIComponent(product.id)}/${section}`, buildProductSectionInput(section, draft, product));
      const updated = mapProductDetail(value);
      if (updated.id !== product.id) throw new ApiError('Phản hồi sản phẩm không khớp yêu cầu.');
      if (mounted.current) onSaved(updated);
    } catch (reason) { if (mounted.current) { setError(reason instanceof Error ? reason.message : 'Không thể lưu. Vui lòng thử lại.'); setConflict(reason instanceof ApiError && reason.status === 409); } }
    finally { sending.current = false; if (mounted.current) setSaving(false); }
  };
  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <KeyboardAvoidingView style={styles.scrim} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View accessibilityViewIsModal style={styles.dialog}>
        <View style={styles.header}><Text style={[ui.title, { flex: 1 }]}>Chỉnh sửa {productEditTitles[section].toLocaleLowerCase('vi')}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng chỉnh sửa" disabled={busy} onPress={close} style={styles.close}><X size={20} color={colors.muted} /></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
          {section === 'basic' && <>{field('name', 'Tên sản phẩm *', { maxLength: 250 })}
            {categories ? <StoreChoicePicker label="Danh mục *" options={categories} selected={[draft.categoryId]} onChange={ids => setField('categoryId', ids[0] ?? '')} editable={!busy} single /> : <Text style={ui.small}>{catalogError || 'Đang tải danh mục…'}</Text>}
            {!!errors.categoryId && <Text accessibilityRole="alert" style={ui.error}>{errors.categoryId}</Text>}
            {!!catalogError && <Button title="Tải lại danh mục" secondary onPress={() => { setCatalogError(''); setCatalogRetry(v => v + 1); }} />}
          </>}
          {section === 'description' && field('description', 'Mô tả', { multiline: true, maxLength: 20000, style: { minHeight: 200 } })}
          {section === 'info' && field('specificationText', 'Thông tin sản phẩm', { multiline: true, maxLength: 20000, style: { minHeight: 200 } })}
          {section === 'images' && <>
            <Text style={ui.small}>Tối đa 5 ảnh. Ảnh đầu tiên là ảnh đại diện.</Text>
            <View style={styles.grid}>{draft.imageUrls.map((url, index) => <View key={index} style={{ flexBasis: 220, flexGrow: 1, minWidth: 0, flexDirection: 'row', gap: 8 }}>
              <StoreImageField label={index === 0 ? 'Ảnh đại diện' : `Ảnh ${index + 1}`} value={url} editable={!saving} fit="contain" showUrl={false} showFrame={false}
                onChange={value => { if (!sending.current) { setDraft(current => ({ ...current, imageUrls: current.imageUrls.map((url, i) => i === index ? value : url) })); setErrors({}); setError(''); } }} onBusyChange={value => setUploads(current => ({ ...current, [index]: value }))} />
              {draft.imageUrls.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel={`Bỏ ảnh ${index + 1}`} disabled={busy} onPress={() => setField('imageUrls', draft.imageUrls.filter((_, i) => i !== index))} style={styles.close}><Trash2 size={18} color={colors.primaryInk} /></Pressable>}
            </View>)}</View>
            {!!errors.imageUrls && <Text accessibilityRole="alert" style={ui.error}>{errors.imageUrls}</Text>}
            {draft.imageUrls.length < 5 && <Button title="Thêm ảnh" secondary disabled={busy} onPress={() => setField('imageUrls', [...draft.imageUrls, ''])} />}
          </>}
          {(section === 'variants' || section === 'stock') && <>
            <Text style={ui.small}>{section === 'stock' ? 'Nhập tổng số lượng trong kho. Số lượng đang giữ cho đơn hàng được bảo toàn.' : 'Thêm, xóa hoặc cập nhật phân loại và giá. Thay đổi chỉ được áp dụng khi lưu.'}</Text>
            {draft.variants.map((row, index) => <View key={row.id} style={{ gap: 12, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 16 }}>
              <View style={ui.between}><Text style={[ui.label, { flex: 1 }]}>{row.name || `Phân loại ${index + 1}`}</Text>
                {section === 'variants' && <Pressable accessibilityRole="button" accessibilityLabel={`Xóa phân loại ${index + 1}`} accessibilityState={{ disabled: !canRemoveVariant(row.id) }}
                  disabled={!canRemoveVariant(row.id)}
                  onPress={() => setField('variants', draft.variants.filter(v => v.id !== row.id))} style={({ pressed }) => [styles.close, { opacity: !canRemoveVariant(row.id) ? 0.35 : pressed ? 0.7 : 1 }]}><Trash2 size={18} color={colors.primaryInk} /></Pressable>}
              </View>
              {section === 'variants' && (product.variants.find(v => v.id === row.id)?.reserved ?? 0) > 0 && <Text style={ui.small}>Đang giữ hàng cho đơn, chưa thể xóa phân loại này.</Text>}
              {section === 'variants' ? <View style={styles.grid}>{variantField(index, 'name', `Tên phân loại ${index + 1} *`)}{variantField(index, 'price', `Giá bán ${index + 1} (VNĐ) *`)}{variantField(index, 'salePrice', `Giá khuyến mãi ${index + 1} (VNĐ)`)}{row.id.startsWith('new:') && variantField(index, 'stock', `Tồn kho ban đầu ${index + 1} *`)}</View>
                : <>{variantField(index, 'stock', `Trong kho ${index + 1} *`)}<Text style={ui.small}>Đang giữ: {product.variants[index]?.reserved.toLocaleString('vi-VN')}</Text></>}
            </View>)}
            {section === 'variants' && <Button title="Thêm phân loại" secondary disabled={busy || draft.variants.length >= 100} onPress={() => setField('variants', [...draft.variants, { id: `new:${++nextVariant.current}`, name: '', price: '', salePrice: '', stock: '0' }])} />}
            {!!errors.variants && <Text accessibilityRole="alert" style={ui.error}>{errors.variants}</Text>}
          </>}
          {section === 'shipping' && <View style={styles.grid}>{(['shippingWeightGrams', 'shippingLengthCm', 'shippingWidthCm', 'shippingHeightCm'] as const).map((key, index) => <View key={key} style={{ flexBasis: 170, flexGrow: 1, minWidth: 0 }}>{field(key, ['Khối lượng (g) *', 'Dài (cm) *', 'Rộng (cm) *', 'Cao (cm) *'][index], { keyboardType: 'number-pad', maxLength: 5 })}</View>)}</View>}
          {section === 'status' && <View style={ui.between}><View style={{ flex: 1, gap: 6 }}><Text style={ui.label}>Hiển thị sản phẩm</Text><Text style={ui.small}>Tắt để tạm ẩn sản phẩm khỏi cửa hàng.</Text></View><Switch accessibilityLabel="Hiển thị sản phẩm" value={draft.isActive} disabled={busy} onValueChange={value => setField('isActive', value)} /></View>}
          {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
          {conflict && <Button title="Tải lại dữ liệu" secondary disabled={busy} onPress={onReload} />}
        </ScrollView>
        <View style={[styles.footer, width >= 600 && { flexDirection: 'row-reverse' }]}><Button title={saving ? 'Đang lưu…' : 'Lưu thay đổi'} onPress={() => void save()} disabled={busy || section === 'basic' && !categories} /><Button title="Hủy" secondary disabled={busy} onPress={close} /></View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
const styles = StyleSheet.create({ scrim: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#10182866', padding: 16 }, dialog: { width: '100%', maxWidth: 840, maxHeight: '92%', backgroundColor: colors.surface, borderRadius: 12, overflow: 'hidden' }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border, gap: 12 }, body: { padding: 18, gap: 16 }, footer: { padding: 16, borderTopWidth: 1, borderColor: colors.border, gap: 10 }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 } });
