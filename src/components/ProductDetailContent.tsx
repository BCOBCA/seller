import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AlignLeft, Boxes, Layers, Pencil, Truck } from 'lucide-react-native';
import { Card } from './ui';
import type { ProductDetail } from '../features/product-detail';
import type { ProductEditSection } from '../features/product-section-edit';
import { colors, money, ui } from '../theme';

export function ProductDetailContent({ product, onEdit }: { product: ProductDetail; onEdit: (section: ProductEditSection) => void }) {
  const shipping = [
    { label: 'Khối lượng', value: product.shippingWeightGrams, unit: 'g' }, { label: 'Dài', value: product.shippingLengthCm, unit: 'cm' },
    { label: 'Rộng', value: product.shippingWidthCm, unit: 'cm' }, { label: 'Cao', value: product.shippingHeightCm, unit: 'cm' },
  ].filter(row => row.value != null);
  const groups = product.specifications.map(group => ({ ...group, items: group.items.filter(item => item.value !== null && String(item.value).trim()) })).filter(group => group.items.length);
  const tabs = [
    ...(product.description.trim() || product.supportsSectionUpdates ? [{ id: 'description', label: 'Mô tả', Icon: AlignLeft }] : []),
    ...(product.variants.length ? [{ id: 'variants', label: 'Phân loại & Giá', Icon: Layers }, { id: 'stock', label: 'Tồn kho', Icon: Boxes }] : []),
    ...(groups.length || shipping.length || product.supportsSectionUpdates ? [{ id: 'info', label: 'Thông tin & Vận chuyển', Icon: Truck }] : []),
  ];
  const [selected, setSelected] = useState(tabs[0]?.id);
  const active = tabs.some(tab => tab.id === selected) ? selected : tabs[0]?.id;
  if (!tabs.length) return null;
  return <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingHorizontal: 12 }}>{tabs.map(tab => <Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: active === tab.id }} onPress={() => setSelected(tab.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 50, paddingHorizontal: 12, borderBottomWidth: 2, borderColor: active === tab.id ? colors.primary : 'transparent' }}><tab.Icon size={16} color={active === tab.id ? colors.primaryInk : colors.muted} /><Text style={{ fontSize: 12, fontWeight: '600', color: active === tab.id ? colors.primaryInk : colors.muted }}>{tab.label}</Text></Pressable>)}</ScrollView>
    <View style={{ borderTopWidth: 1, borderColor: colors.border, padding: 18, gap: 16 }}>
      {product.supportsSectionUpdates && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
        {(active === 'info' ? [{ id: 'info' as const, label: 'Sửa thông tin sản phẩm' }, { id: 'shipping' as const, label: 'Sửa vận chuyển' }] : [{ id: active as ProductEditSection, label: active === 'description' ? 'Sửa mô tả' : active === 'stock' ? 'Sửa tồn kho' : 'Sửa phân loại và giá' }]).map(action => <Pressable key={action.id} accessibilityRole="button" accessibilityLabel={action.label} onPress={() => onEdit(action.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 7 }}><Pencil size={15} color={colors.primaryInk} /><Text style={[ui.small, { color: colors.primaryInk, fontWeight: '600' }]}>{action.label}</Text></Pressable>)}
      </View>}
      {active === 'description' && <Text selectable style={ui.body}>{product.description || 'Chưa có mô tả.'}</Text>}
      {active === 'variants' && product.variants.map(row => <View key={row.id} style={{ gap: 8, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 16 }}>
        <View style={[ui.between, { flexWrap: 'wrap' }]}><Text style={ui.label}>{row.name}</Text><Text style={[ui.label, { color: colors.primaryInk }]}>{money(row.salePrice ?? row.price)}</Text></View>
        <Text selectable style={ui.small}>SKU: {row.sku}</Text>
        {row.salePrice != null && row.salePrice < row.price && <Text style={ui.small}>Giá gốc: {money(row.price)}</Text>}
        <Text style={ui.small}>{row.active ? 'Đang sử dụng' : 'Tạm ngừng'} · Có thể bán: {row.available.toLocaleString('vi-VN')}</Text>
      </View>)}
      {active === 'stock' && product.variants.map(row => <View key={row.id} style={{ gap: 10, borderBottomWidth: 1, borderColor: colors.border, paddingBottom: 16 }}>
        <Text style={ui.label}>{row.name}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
          {[['Trong kho', row.stock], ['Đã giữ', row.reserved], ['Có thể bán', row.available]].map(([label, value]) => <View key={label} style={{ minWidth: 80, gap: 4 }}><Text style={ui.small}>{label}</Text><Text style={ui.label}>{Number(value).toLocaleString('vi-VN')}</Text></View>)}
        </View>
      </View>)}
      {active === 'info' && <>
        {groups.map((group, index) => <View key={`${group.name}:${index}`} style={{ gap: 10 }}>
          {group.items.map(item => item.key === 'free_text' ? <Text key={item.key} selectable style={ui.body}>{String(item.value)}</Text> : <View key={item.key} style={{ gap: 3 }}><Text style={ui.small}>{item.label}</Text><Text selectable style={ui.body}>{typeof item.value === 'boolean' ? item.value ? 'Có' : 'Không' : String(item.value)}{item.unit ? ` ${item.unit}` : ''}</Text></View>)}
        </View>)}
        {!!shipping.length && <View style={{ gap: 12 }}><Text style={ui.label}>Thông tin đóng gói</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>{shipping.map(row => <View key={row.label} style={{ minWidth: 90, gap: 4 }}><Text style={ui.small}>{row.label}</Text><Text style={ui.body}>{row.value?.toLocaleString('vi-VN')} {row.unit}</Text></View>)}</View></View>}
      </>}
    </View>
  </Card>;
}
