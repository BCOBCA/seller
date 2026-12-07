import React, { useRef } from 'react';
import { Switch, Text, View } from 'react-native';
import { Button, Card, Field } from './ui';
import type { CreateProductState } from '../features/use-create-product';
import { emptyProductVariant, MAX_PRODUCT_VARIANTS } from '../features/product-create';
import { colors, sectionHeading, ui } from '../theme';

export function ProductVariantsEditor({ state }: { state: CreateProductState }) {
  const sequence = useRef(0);
  const { draft, busy, errors } = state;
  const newRow = () => emptyProductVariant(`variant-${++sequence.current}`);
  const toggle = (enabled: boolean) => {
    if (enabled && !draft.variants.length) state.setField('variants', [{ ...newRow(), price: draft.price, salePrice: draft.salePrice, stock: draft.stock }, newRow()]);
    state.setField('hasVariants', enabled);
  };
  const field = (key: 'price' | 'salePrice' | 'stock', label: string, index?: number) => {
    const value = index == null ? draft[key] : draft.variants[index][key];
    const error = errors[index == null ? key : `variants.${index}.${key}`];
    return <View style={{ gap: 6, flexGrow: 1, flexBasis: 180, minWidth: 0 }}>
      <Field compact label={label} value={value} keyboardType="number-pad" maxLength={key === 'stock' ? 10 : 16} editable={!busy} onChangeText={text => index == null ? state.setField(key, text) : state.setField('variants', draft.variants.map((row, i) => i === index ? { ...row, [key]: text } : row))} />
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    </View>;
  };
  return <Card>
    <Text {...sectionHeading} style={ui.title}>Giá bán và phân loại</Text>
    <View style={ui.between}><Text style={[ui.label, { flex: 1 }]}>Sản phẩm có phân loại</Text><Switch accessibilityLabel="Sản phẩm có phân loại" value={draft.hasVariants} disabled={busy || !state.options?.supportsVariants} onValueChange={toggle} trackColor={{ false: colors.border, true: '#F1ABA8' }} /></View>
    <Text style={ui.small}>Mỗi phân loại có giá và tồn kho riêng. Ví dụ: Trắng / M, Trắng / L, Đen / 128GB hoặc Hộp 500g.</Text>
    {draft.hasVariants ? <>
      {draft.variants.map((row, index) => <View key={row.key} style={{ gap: 10, borderTopWidth: 1, borderColor: colors.border, paddingTop: 12 }}>
        <Text style={ui.label}>Phân loại {index + 1}</Text>
        <Field compact label={`Tên phân loại ${index + 1} *`} value={row.name} maxLength={150} editable={!busy} placeholder="Ví dụ: Trắng / M" onChangeText={name => state.setField('variants', draft.variants.map((item, i) => i === index ? { ...item, name } : item))} />
        {!!errors[`variants.${index}.name`] && <Text accessibilityRole="alert" style={ui.error}>{errors[`variants.${index}.name`]}</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{field('price', 'Giá bán (VNĐ) *', index)}{field('salePrice', 'Giá khuyến mãi (VNĐ)', index)}{field('stock', 'Số lượng tồn kho *', index)}</View>
        {draft.variants.length > 1 && <Button title={`Xóa phân loại ${index + 1}`} secondary disabled={busy} onPress={() => state.setField('variants', draft.variants.filter((_, i) => i !== index))} />}
      </View>)}
      {!!errors.variants && <Text accessibilityRole="alert" style={ui.error}>{errors.variants}</Text>}
      <Button title="Thêm phân loại" secondary disabled={busy || draft.variants.length >= MAX_PRODUCT_VARIANTS} onPress={() => state.setField('variants', [...draft.variants, newRow()])} />
    </> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{field('price', 'Giá bán (VNĐ) *')}{field('salePrice', 'Giá khuyến mãi (VNĐ)')}{field('stock', 'Số lượng tồn kho *')}</View>}
  </Card>;
}
