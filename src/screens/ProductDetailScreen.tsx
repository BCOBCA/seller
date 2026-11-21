import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Boxes, Check, Copy, Layers, Pencil, Tag } from 'lucide-react-native';
import { Button, Card, Page } from '../components/ui';
import { PRODUCT_GALLERY_WIDTH, ProductDetailGallery } from '../components/ProductDetailGallery';
import { ProductDetailContent } from '../components/ProductDetailContent';
import { ProductSectionEditor } from '../components/ProductSectionEditor';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { useProductDetail } from '../features/use-product-detail';
import type { ProductDetail } from '../features/product-detail';
import type { ProductEditSection } from '../features/product-section-edit';
import { colors, dateTime, money, ui } from '../theme';

export default function ProductDetailScreen() {
  const { shop, addCreatedProduct } = useSeller();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = queryValue(params.id);
  const state = useProductDetail(shop.id, id);
  return <Page title="Chi tiết sản phẩm" subtitle="Xem thông tin, phân loại và tồn kho sản phẩm." back maxWidth={1280} action={<View />}>
    {state.loading ? <Card><ActivityIndicator color={colors.primary} /><Text style={ui.small}>Đang tải sản phẩm…</Text></Card>
      : state.product ? <ProductDetailView key={`${shop.id}/${id}`} product={state.product} storeId={shop.id} onReload={state.retry} onSaved={next => { state.accept(next); addCreatedProduct(shop.id, next); }} />
        : <Card><Text style={ui.title}>{state.status === 404 ? 'Không tìm thấy sản phẩm' : 'Chưa tải được sản phẩm'}</Text><Text accessibilityRole="alert" style={ui.error}>{state.error ?? 'Vui lòng chọn sản phẩm của cửa hàng.'}</Text><Button title="Thử lại" secondary onPress={state.retry} /></Card>}
  </Page>;
}

function ProductDetailView({ product, storeId, onSaved, onReload }: { product: ProductDetail; storeId: string; onSaved: (product: ProductDetail) => void; onReload: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [editing, setEditing] = useState<ProductEditSection | null>(null);
  const editButton = (section: ProductEditSection, label: string) => product.supportsSectionUpdates ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setEditing(section)} style={styles.editButton}><Pencil size={15} color={colors.primaryInk} /><Text style={[ui.small, { color: colors.primaryInk, fontWeight: '600' }]}>{label}</Text></Pressable> : null;
  const status = !product.active ? 'Tạm ẩn' : product.stock === 0 ? 'Hết hàng' : 'Đang bán';
  const tone = !product.active ? colors.muted : product.stock === 0 ? colors.amber : colors.green;
  const copy = async () => { try { await navigator.clipboard.writeText(product.sku); setCopied(true); setCopyError(''); } catch { setCopyError('Không sao chép được mã. Bạn có thể chọn mã để sao chép.'); } };
  const single = product.variants.length === 1 ? product.variants[0] : undefined;
  const metrics = [{ label: 'Danh mục', value: product.category, Icon: Tag }, { label: 'Phân loại', value: String(product.variants.length), Icon: Layers }, { label: 'Có thể bán', value: product.stock.toLocaleString('vi-VN'), Icon: Boxes }].filter(row => row.value);
  return <><View style={[styles.layout, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
    <View style={[styles.main, wide && { flex: 1 }]}>
      <Card><View style={{ flexDirection: width >= 900 ? 'row' : 'column', gap: 22 }}>
        <View style={{ gap: 10, minWidth: 0, width: PRODUCT_GALLERY_WIDTH, maxWidth: '100%' }}><ProductDetailGallery product={product} />{editButton('images', 'Sửa ảnh sản phẩm')}</View>
        <View style={[{ minWidth: 0, gap: 16 }, width >= 900 && { flex: 1 }]}>
          <Text style={styles.name}>{product.name}</Text>
          {editButton('basic', 'Sửa thông tin cơ bản')}
          {!!product.sku && <View style={styles.skuRow}><Text selectable style={[ui.small, { flex: 1, minWidth: 0 }]}>Mã sản phẩm: {product.sku}</Text>
            {Platform.OS === 'web' && typeof navigator !== 'undefined' && !!navigator.clipboard && <Pressable accessibilityRole="button" accessibilityLabel="Sao chép mã sản phẩm" onPress={() => void copy()} style={styles.copy}>{copied ? <Check size={16} color={colors.green} /> : <Copy size={16} color={colors.muted} />}</Pressable>}
          </View>}
          {!!copyError && <Text accessibilityRole="alert" style={ui.error}>{copyError}</Text>}
          <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 16, gap: 6 }}><Text style={ui.small}>Giá bán</Text><Text style={styles.price}>{product.variants.length > 1 ? 'Từ ' : ''}{money(product.price)}</Text>
            {single?.salePrice != null && single.salePrice < single.price && <Text style={{ ...ui.small, textDecorationLine: 'line-through' }}>{money(single.price)}</Text>}
          </View>
          <View style={styles.metrics}>{metrics.map(row => <View key={row.label} style={styles.metric}><row.Icon size={18} color={colors.muted} /><Text style={ui.small}>{row.label}</Text><Text style={ui.label}>{row.value}</Text></View>)}</View>
        </View>
      </View></Card>
      <ProductDetailContent product={product} onEdit={setEditing} />
    </View>
    <View style={wide ? { width: 260 } : undefined}><Card>
      <View style={{ gap: 8, padding: 12, borderRadius: 8, backgroundColor: !product.active ? colors.background : product.stock === 0 ? colors.amberSoft : colors.greenSoft }}>
        <Text style={{ ...ui.label, color: tone }}>● {status}</Text><Text style={ui.small}>{!product.active ? 'Sản phẩm đang được tạm ẩn.' : product.stock === 0 ? 'Sản phẩm đã hết tồn kho khả dụng.' : 'Sản phẩm đang mở bán.'}</Text>
      </View>
      {editButton('status', 'Sửa trạng thái hiển thị')}
      <Text style={ui.small}>Ngày tạo</Text><Text style={ui.label}>{dateTime(product.createdAt)}</Text>
      <Text style={ui.small}>Cập nhật gần nhất</Text><Text style={ui.label}>{dateTime(product.updatedAt)}</Text>
    </Card></View>
  </View>
    {editing && <ProductSectionEditor key={editing} section={editing} product={product} storeId={storeId} onClose={() => setEditing(null)} onReload={() => { setEditing(null); onReload(); }} onSaved={next => { onSaved(next); setEditing(null); }} />}
  </>;
}
const styles = StyleSheet.create({
  editButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 7, alignSelf: 'flex-start' },
  layout: { gap: 16 }, main: { gap: 16, minWidth: 0 }, name: { fontSize: 19, lineHeight: 28, fontWeight: '700', color: colors.text }, price: { fontSize: 25, lineHeight: 34, fontWeight: '800', color: colors.primaryInk },
  skuRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.background, paddingHorizontal: 10, borderRadius: 6 }, copy: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, backgroundColor: colors.background, padding: 14, borderRadius: 8 }, metric: { flexBasis: 100, flexGrow: 1, minWidth: 0, gap: 6 },
});
