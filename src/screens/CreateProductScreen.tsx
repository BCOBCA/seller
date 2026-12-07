import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import { ImagePlus, PackagePlus, Trash2 } from 'lucide-react-native';
import { Button, Card, Field, Page } from '../components/ui';
import { ProductVariantsEditor } from '../components/ProductVariantsEditor';
import { ProductAttributeFields } from '../components/ProductAttributeFields';
import { StoreChoicePicker } from '../components/store/StoreChoicePicker';
import { StoreImageField } from '../components/store/StoreImageField';
import { useSeller } from '../features/store';
import { useCreateProduct } from '../features/use-create-product';
import { categoryChoices, MAX_PRODUCT_IMAGES } from '../features/product-create';
import { colors, sectionHeading, ui } from '../theme';

type TextKey = 'name' | 'description' | 'price' | 'salePrice' | 'stock' | 'shippingWeightGrams' | 'shippingLengthCm' | 'shippingWidthCm' | 'shippingHeightCm';

export default function CreateProductScreen() {
  const { shop } = useSeller();
  return <CreateProductForm key={shop.id} />;
}

function CreateProductForm() {
  const { width } = useWindowDimensions();
  const wide = width >= 1024;
  const { shop, addCreatedProduct } = useSeller();
  const router = useRouter();
  const focused = useIsFocused();
  const focusRef = useRef(focused);
  useEffect(() => { focusRef.current = focused; }, [focused]);
  const state = useCreateProduct(shop.id, addCreatedProduct);
  const { draft, busy, options, errors } = state;
  const errorRef = useRef<React.ElementRef<typeof Text>>(null);
  useEffect(() => { if (state.error) errorRef.current?.focus(); }, [state.error]);
  const field = (key: TextKey, label: string, props: TextInputProps = {}) => <View style={styles.field}>
    <Field compact label={label} value={draft[key]} onChangeText={value => state.setField(key, value)} editable={!busy} aria-invalid={!!errors[key]} autoGrow={!!props.multiline} {...props} />
    {!!errors[key] && <Text accessibilityRole="alert" style={ui.error}>{errors[key]}</Text>}
  </View>;
  const save = async () => { if (await state.submit() && focusRef.current) router.replace('/products'); };
  const cancel = <Button title="Hủy" secondary disabled={busy} onPress={() => router.canGoBack() ? router.back() : router.replace('/products')} />;
  return <Page title="Thêm sản phẩm" subtitle={`Tạo sản phẩm mới cho ${shop.name}`} maxWidth={1160} back action={<View />}>
    {!options ? <Card>
      {state.optionsError ? <><Text accessibilityRole="alert" style={ui.error}>{state.optionsError}</Text><Button title="Tải lại danh mục" onPress={state.retryOptions} /></>
        : <><ActivityIndicator color={colors.primary} /><Text style={ui.small}>Đang tải danh mục và thương hiệu…</Text></>}
    </Card> : <>
      {(!options.brands.length || !options.categories.length) && <Card><Text accessibilityRole="alert" style={ui.error}>Chưa có thương hiệu hoặc danh mục đang hoạt động. Vui lòng liên hệ quản trị viên trước khi tạo sản phẩm.</Text></Card>}
      {!options.supportsFreeText && <Card><Text accessibilityRole="alert" style={ui.error}>Máy chủ cần được cập nhật để lưu thông số tự do và phân loại mới. Vui lòng thử lại sau khi cập nhật.</Text></Card>}
      <Card>
        <Text {...sectionHeading} style={ui.title}>Thông tin cơ bản</Text>
        {field('name', 'Tên sản phẩm *', { placeholder: 'Ví dụ: Trà sen Tây Hồ 100g', maxLength: 250 })}
        <View style={styles.inputGrid}><View style={styles.choice}>
        <StoreChoicePicker compact label="Danh mục *" options={categoryChoices(options.categories)} selected={draft.categoryId ? [draft.categoryId] : []} onChange={ids => state.setField('categoryId', ids[0] ?? '')} editable={!busy} single />
        {!!errors.categoryId && <Text accessibilityRole="alert" style={ui.error}>{errors.categoryId}</Text>}
        </View><View style={styles.choice}>
        <StoreChoicePicker compact label="Thương hiệu *" options={options.brands} selected={draft.brandId ? [draft.brandId] : []} onChange={ids => state.setField('brandId', ids[0] ?? '')} editable={!busy} single />
        {!!errors.brandId && <Text accessibilityRole="alert" style={ui.error}>{errors.brandId}</Text>}
        <Text style={ui.small}>Nếu không tìm thấy thương hiệu phù hợp, chọn “Khác / Chưa có trong danh sách”.</Text>
        </View></View>
        {field('description', 'Mô tả', { multiline: true, maxLength: 20000, placeholder: 'Công dụng, chất liệu, hướng dẫn sử dụng…' })}
      </Card>
      <Card>
        <Text {...sectionHeading} style={ui.title}>Ảnh sản phẩm *</Text>
        <Text style={ui.small}>Thêm tối đa {MAX_PRODUCT_IMAGES} ảnh. Ảnh đầu tiên là ảnh đại diện của sản phẩm.</Text>
        <View style={styles.photoGrid}>
        {draft.imageUrls.map((url, index) => <View key={index} style={styles.imageRow}>
          <StoreImageField label={index === 0 ? 'Ảnh đại diện' : `Ảnh ${index + 1}`} value={url} onChange={value => state.setImageUrl(index, value)} editable={!state.saving} onBusyChange={value => state.setImageUploading(index, value)} fit="contain" showUrl={false} showFrame={false} />
          {draft.imageUrls.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel={`Bỏ ảnh ${index + 1}`} disabled={busy} onPress={() => state.setField('imageUrls', draft.imageUrls.filter((_, i) => i !== index))} style={styles.remove}><Trash2 size={19} color={colors.primaryInk} /></Pressable>}
        </View>)}
        </View>
        {!!errors.imageUrls && <Text accessibilityRole="alert" style={ui.error}>{errors.imageUrls}</Text>}
        {draft.imageUrls.length < MAX_PRODUCT_IMAGES && <Button title="Thêm ảnh" icon={<ImagePlus size={17} color={colors.primaryInk} />} secondary disabled={busy} onPress={() => state.setField('imageUrls', [...draft.imageUrls, ''])} />}
      </Card>
      <ProductVariantsEditor state={state} />
      <ProductAttributeFields state={state} />
      <Card>
        <Text {...sectionHeading} style={ui.title}>Vận chuyển</Text>
        <Text style={ui.small}>Nhập khối lượng và kích thước sau khi đóng gói để tính phí giao hàng.</Text>
        <View style={styles.dimensions}>
          <View style={styles.dimension}>{field('shippingWeightGrams', 'Khối lượng (g) *', { keyboardType: 'number-pad', placeholder: '300', maxLength: 5 })}</View>
          {(['shippingLengthCm', 'shippingWidthCm', 'shippingHeightCm'] as const).map((key, index) => <View key={key} style={styles.dimension}>{field(key, `${['Dài', 'Rộng', 'Cao'][index]} (cm) *`, { keyboardType: 'number-pad', maxLength: 3 })}</View>)}
        </View>
      </Card>
      <Card><View style={ui.between}><View style={styles.statusText}><Text style={ui.label}>Hiển thị sản phẩm</Text><Text style={ui.small}>Tắt để lưu sản phẩm ở trạng thái tạm ẩn.</Text></View><Switch accessibilityLabel="Hiển thị sản phẩm" disabled={busy} value={draft.isActive} onValueChange={value => state.setField('isActive', value)} trackColor={{ false: colors.border, true: '#F1ABA8' }} thumbColor={draft.isActive ? colors.primary : colors.surface} /></View></Card>
      {!!state.error && <Text ref={errorRef} {...(Platform.OS === 'web' ? { tabIndex: -1 } : {})} accessibilityRole="alert" style={ui.error}>{state.error}</Text>}
      <View style={[styles.actions, wide && styles.actionsWide]}>
      <View style={wide && styles.primaryAction}><Button title={state.saving ? 'Đang tạo sản phẩm…' : busy ? 'Đang tải ảnh…' : 'Tạo sản phẩm'} icon={<PackagePlus size={18} color={colors.surface} />} disabled={busy || !options.supportsFreeText || !options.brands.length || !options.categories.length} onPress={() => void save()} /></View>
      <View style={wide && styles.cancelAction}>{cancel}</View>
      </View>
    </>}
    {!options && cancel}
  </Page>;
}

const styles = StyleSheet.create({
  inputGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, choice: { flexBasis: 240, flexGrow: 1, minWidth: 0, gap: 6 },
  field: { gap: 6 }, dimensions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, dimension: { flexBasis: 140, flexGrow: 1, minWidth: 0 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, imageRow: { flexBasis: 174, flexGrow: 1, maxWidth: 210, minWidth: 0, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  actions: { gap: 10 }, actionsWide: { flexDirection: 'row-reverse', justifyContent: 'flex-start' }, primaryAction: { width: 220 }, cancelAction: { width: 120 },
  remove: { minHeight: 44, width: 44, alignItems: 'center', justifyContent: 'center' }, statusText: { flex: 1, gap: 4 },
});
