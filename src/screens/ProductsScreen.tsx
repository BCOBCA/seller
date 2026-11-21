import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowUpRight, Eye, Plus } from 'lucide-react-native';
import { Button, Card, EmptyState, Page, ProductPicture, SearchField } from '../components/ui';
import { filterProducts, productFilters, queryValue } from '../features/model';
import type { Product } from '../features/model';
import { useSeller } from '../features/store';
import { colors, money, ui } from '../theme';

function ProductStatus({ product }: { product: Product }) {
  const hidden = !product.active;
  const empty = !hidden && product.stock === 0;
  const color = hidden ? colors.muted : empty ? colors.amber : colors.green;
  return <View style={[styles.badge, { backgroundColor: hidden ? colors.background : empty ? colors.amberSoft : colors.greenSoft }]}>
    <View style={[styles.dot, { backgroundColor: color }]} /><Text style={{ color, fontSize: 11, fontWeight: '600' }}>{hidden ? 'Tạm ẩn' : empty ? 'Hết hàng' : 'Đang bán'}</Text>
  </View>;
}

export default function ProductsScreen() {
  const { products, toggleProduct, canWrite } = useSeller();
  const { width } = useWindowDimensions();
  const desktop = width >= 1024;
  const router = useRouter();
  const params = useLocalSearchParams<{ low?: string | string[]; filter?: string | string[] }>();
  const [query, setQuery] = useState('');
  useFocusEffect(useCallback(() => { setQuery(''); }, []));
  const filter = productFilters.find(option => option.key === queryValue(params.filter))?.key ?? 'all';
  const lowOnly = queryValue(params.low) === '1';
  const matching = filterProducts(products, query, 'all');
  const tabs = productFilters.map(option => ({ ...option, label: `${option.label} (${filterProducts(matching, '', option.key).length})` }));
  const visible = filterProducts(matching, '', filter).filter(product => !lowOnly || (product.active && product.stock <= 5));
  const open = (product: Product) => router.push(`/product/${product.id}`);
  const identity = (product: Product) => <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${product.name}`} onPress={() => open(product)} style={styles.identity}>
    <ProductPicture art={product.art} imageUrl={product.imageUrl} size={desktop ? 56 : 64} fit="contain" />
    <View style={styles.productText}><Text numberOfLines={2} style={styles.productName}>{product.name}</Text>
      {!!product.category && <Text numberOfLines={1} style={ui.small}>{product.category}</Text>}
      <Text numberOfLines={1} style={styles.identifier} accessibilityLabel={`Mã định danh: ${product.id}`}>ID: {product.id.slice(-8).toUpperCase()}</Text>
    </View>
  </Pressable>;
  const price = (product: Product) => <Text style={styles.price}>{(product.variantCount ?? 1) > 1 ? 'Từ ' : ''}{money(product.price)}</Text>;
  const stock = (product: Product) => <Text style={[styles.stock, product.stock <= 5 && { color: colors.amber }]}>{product.stock.toLocaleString('vi-VN')}</Text>;
  const variants = (product: Product) => `${product.variantCount ?? 1} phân loại`;
  const action = (product: Product) => <View style={styles.rowActions}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${product.name}`} onPress={() => open(product)} style={styles.detailButton}>
      {desktop ? <Eye size={17} color={colors.muted} /> : <><Text style={styles.detailText}>Xem chi tiết</Text><ArrowUpRight size={15} color={colors.primaryInk} /></>}
    </Pressable>
    {canWrite && <Switch accessibilityLabel={`Hiển thị ${product.name}`} value={product.active} onValueChange={() => toggleProduct(product.id)} />}
  </View>;
  return <Page title="Sản phẩm" maxWidth={1280} showHeader={false}>
    <View style={[styles.toolbar, desktop && styles.toolbarWide]}>
      <Button compact secondary title="Đánh giá sản phẩm" onPress={() => router.push('/reviews')} />
      <View style={styles.search}><SearchField value={query} onChangeText={setQuery} placeholder="Tìm theo tên sản phẩm" /></View>
      {desktop ? <Button title="Thêm sản phẩm" icon={<Plus color={colors.surface} size={18} />} onPress={() => router.push('/product/new')} />
        : <Pressable accessibilityRole="button" accessibilityLabel="Thêm sản phẩm" onPress={() => router.push('/product/new')} style={({ pressed }) => [styles.addButton, { opacity: pressed ? 0.8 : 1 }]}><Plus color={colors.surface} size={20} /></Pressable>}
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filters, !desktop && { gap: 6 }]}>
      {tabs.map(tab => <Pressable key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: filter === tab.key }} onPress={() => router.setParams({ filter: tab.key, low: undefined })} style={[styles.tab, !desktop && styles.compactTab, filter === tab.key && styles.activeTab]}>
        <Text style={[styles.tabText, !desktop && styles.compactTabText, filter === tab.key && styles.activeTabText]}>{tab.label}</Text>
      </Pressable>)}
    </ScrollView>
    {lowOnly && <Button title="Sắp hết hàng (tồn kho ≤ 5) · Bỏ lọc" secondary onPress={() => router.setParams({ low: undefined })} />}
    <Text style={ui.small}>{visible.length} sản phẩm{lowOnly ? ' cần bổ sung tồn kho' : ' trong danh sách'}</Text>
    {!visible.length ? <EmptyState title={products.length ? 'Chưa có kết quả' : 'Chưa có sản phẩm'} message={products.length ? 'Thử đổi từ khóa hoặc bộ lọc để tìm lại.' : 'Thêm sản phẩm đầu tiên cho cửa hàng của bạn.'} />
      : desktop ? <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={[styles.heading, styles.productColumn]}>Sản phẩm</Text><Text style={[styles.heading, styles.variantColumn]}>Phân loại</Text>
          <Text style={[styles.heading, styles.priceColumn]}>Giá bán</Text><Text style={[styles.heading, styles.stockColumn]}>Tồn kho</Text>
          <Text style={[styles.heading, styles.statusColumn]}>Trạng thái</Text><Text style={[styles.heading, styles.actionColumn]}>Thao tác</Text>
        </View>
        {visible.map(product => <View key={product.id} style={styles.tableRow}>
          <View style={styles.productColumn}>{identity(product)}</View><Text style={[ui.small, styles.variantColumn]}>{variants(product)}</Text>
          <View style={styles.priceColumn}>{price(product)}</View><View style={styles.stockColumn}>{stock(product)}</View>
          <View style={styles.statusColumn}><ProductStatus product={product} /></View><View style={styles.actionColumn}>{action(product)}</View>
        </View>)}
      </View> : <View style={styles.mobileList}>{visible.map(product => <Card key={product.id}>
        <View style={styles.mobileTop}>{identity(product)}</View>
        <View style={styles.mobilePricing}>{price(product)}<ProductStatus product={product} /></View>
        <View style={styles.mobileFooter}><View style={{ gap: 4 }}><Text style={ui.small}>{variants(product)}</Text><View style={ui.row}><Text style={ui.small}>Tồn kho</Text>{stock(product)}</View></View>{action(product)}</View>
      </Card>)}</View>}
  </Page>;
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8 }, toolbarWide: { gap: 12, justifyContent: 'space-between' }, search: { flex: 1, minWidth: 0 },
  addButton: { width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.primaryAction },
  filters: { gap: 8, paddingVertical: 2 }, tab: { minHeight: 42, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface, justifyContent: 'center' },
  activeTab: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction }, tabText: { fontSize: 12, fontWeight: '600', color: colors.muted }, activeTabText: { color: colors.surface },
  compactTab: { minHeight: 36, paddingHorizontal: 10, borderRadius: 6 }, compactTabText: { fontSize: 11 },
  table: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface },
  tableHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#F7F7FA', paddingHorizontal: 20, paddingVertical: 14 },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderTopWidth: 1, borderColor: colors.border, minHeight: 100 },
  heading: { fontSize: 11, fontWeight: '600', color: colors.muted }, productColumn: { flex: 1, minWidth: 0 }, variantColumn: { width: 96 }, priceColumn: { width: 136 },
  stockColumn: { width: 66 }, statusColumn: { width: 104, alignItems: 'flex-start' }, actionColumn: { width: 68, alignItems: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }, productText: { flex: 1, minWidth: 0, gap: 3 },
  productName: { fontSize: 13, lineHeight: 19, color: colors.text, fontWeight: '600' }, identifier: { fontSize: 10, lineHeight: 15, color: colors.muted },
  price: { color: colors.primaryInk, fontSize: 13, fontWeight: '700', lineHeight: 20 }, stock: { fontSize: 13, color: colors.text, fontWeight: '600' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 6 }, dot: { width: 5, height: 5, borderRadius: 3 },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 8 }, detailButton: { minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  detailText: { color: colors.primaryInk, fontSize: 12, fontWeight: '600' }, mobileList: { gap: 12 }, mobileTop: { flexDirection: 'row' },
  mobilePricing: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  mobileFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, borderColor: colors.border, paddingTop: 12 },
});
