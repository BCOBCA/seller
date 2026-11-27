import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { PackageOpen } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { DashboardPanel, panelStyles } from './DashboardPanel';
import { ProductPicture } from '../ui';
import type { BestSellingProduct } from '../../features/dashboard';
import { colors, money } from '../../theme';

export function TopProducts({ products, style }: { products: BestSellingProduct[]; style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  return <DashboardPanel title="Sản phẩm bán chạy" action={() => router.navigate('/products')} style={[styles.panel, style]}>
    {products.length === 0 ? <View style={panelStyles.empty}><PackageOpen size={30} color="#C7C1CA" /><Text style={panelStyles.emptyText}>Chưa có sản phẩm từ đơn hàng hoàn thành trong kỳ này.</Text></View> : products.map((product, index) => <Pressable key={product.id} accessibilityRole={product.available ? 'button' : undefined} accessibilityLabel={`${product.name}, đã bán ${product.sold}${product.available ? '. Xem sản phẩm' : '. Không còn trong danh mục'}`} accessibilityState={{ disabled: !product.available }} disabled={!product.available} onPress={() => router.push(`/product/${product.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={[styles.rank, { backgroundColor: ['#FFF2CD', '#EFF0F4', '#F9EADF', '#F4F2F5', '#F4F2F5'][index] }]}><Text style={[styles.rankText, { color: ['#C79111', '#8B90A0', '#BA8157', '#A19CA8', '#A19CA8'][index] }]}>{index + 1}</Text></View>
      <ProductPicture art={product.art} imageUrl={product.imageUrl} size={42} fit="contain" />
      <View style={styles.info}><Text numberOfLines={2} style={styles.name}>{product.name}</Text><Text style={styles.sold}>Đã bán: {product.sold.toLocaleString('vi-VN')}</Text></View>
      {product.price !== null ? <Text style={styles.price}>{money(product.price)}</Text> : <Text style={styles.archived}>Ngoài danh mục</Text>}
    </Pressable>)}
  </DashboardPanel>;
}
const styles = StyleSheet.create({
  panel: { minHeight: 340 },
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  rank: { width: 21, height: 24, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 11, fontWeight: '700' },
  info: { flex: 1, minWidth: 0, gap: 5 },
  name: { fontSize: 12, lineHeight: 17, color: colors.text, fontWeight: '500' },
  sold: { fontSize: 11, color: '#8A8492' },
  price: { fontSize: 12, fontWeight: '700', color: '#E72C3B' },
  archived: { maxWidth: 70, fontSize: 10, lineHeight: 15, color: colors.muted, textAlign: 'right' },
});
