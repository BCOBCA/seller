import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowRight, ChevronRight, ShoppingBag } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { ProductPicture, StatusBadge } from '../ui';
import { orderTotal } from '../../features/model';
import type { Order, Product } from '../../features/model';
import { colors, dateTime, money, sectionHeading } from '../../theme';

export function RecentOrders({ orders, products }: { orders: Order[]; products: Product[] }) {
  const router = useRouter();
  const recent = [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 5);
  return <View style={styles.panel}>
    <View style={styles.heading}><Text {...sectionHeading} style={styles.title}>Đơn hàng gần đây</Text><Pressable accessibilityRole="button" onPress={() => router.navigate('/orders')} style={({ pressed }) => [styles.all, pressed && styles.pressed]}><Text style={styles.link}>Xem tất cả</Text><ArrowRight size={14} color={colors.primaryInk} /></Pressable></View>
    <OrdersTable orders={recent} products={products} showCustomer />
    {recent.length === 0 && <View style={styles.empty}><ShoppingBag size={30} strokeWidth={1.5} color={colors.muted} /><Text style={styles.emptyTitle}>Chưa có đơn hàng</Text><Text style={styles.secondary}>Các đơn hàng mới của cửa hàng sẽ xuất hiện tại đây.</Text></View>}
  </View>;
}

export function OrdersTable({ orders, products, showCustomer = false }: { orders: Order[]; products: Product[]; showCustomer?: boolean }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const productsById = new Map(products.map(product => [product.id, product]));
  if (showCustomer && width < 1024) return <View>
    {orders.map(order => {
      const item = order.items[0];
      const product = productsById.get(item?.productId);
      return <Pressable key={order.id} accessibilityRole="button" accessibilityLabel={`Xem đơn ${order.code ?? order.id}, ${order.customer}`} onPress={() => router.push(`/order/${order.id}`)} style={({ pressed }) => [styles.mobileOrder, pressed && styles.pressed]}>
        <View style={styles.mobileHeader}><Text numberOfLines={1} style={[styles.orderCode, styles.mobileCode]}>#{order.code ?? order.id.slice(0, 8)}</Text><StatusBadge status={order.status} /></View>
        <View style={styles.productCell}><ProductPicture art={product?.art ?? 'gift'} imageUrl={product?.imageUrl} size={52} fit="contain" /><View style={styles.productName}><Text numberOfLines={2} style={styles.orderCode}>{order.customer}</Text><Text numberOfLines={2} style={styles.secondary}>{item?.name ?? 'Đơn hàng'}</Text>{order.items.length > 1 && <Text style={styles.secondary}>+{order.items.length - 1} sản phẩm khác</Text>}</View><ChevronRight size={16} color={colors.muted} /></View>
        <View style={styles.mobileFooter}><Text style={styles.secondary}>{dateTime(order.createdAt)}</Text><Text style={styles.mobileTotal}>{money(orderTotal(order))}</Text></View>
      </Pressable>;
    })}
  </View>;
  return <>
    {width < 700 && orders.length > 0 && <Text style={styles.hint}>Cuộn ngang để xem đầy đủ thông tin đơn hàng</Text>}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={styles.table}>
        <View style={[styles.row, styles.tableHead]}><Text style={[styles.columnLabel, styles.code]}>Mã đơn hàng</Text><Text style={[styles.columnLabel, styles.product]}>{showCustomer ? 'Khách hàng / Sản phẩm' : 'Sản phẩm'}</Text><Text style={[styles.columnLabel, styles.value]}>Giá trị</Text><Text style={[styles.columnLabel, styles.time]}>Thời gian</Text><Text style={[styles.columnLabel, styles.status]}>Trạng thái</Text><View style={styles.chevron} /></View>
        {orders.map(order => {
          const item = order.items[0];
          const product = productsById.get(item?.productId);
          return <Pressable key={order.id} accessibilityRole="button" accessibilityLabel={`Xem đơn ${order.code ?? order.id}`} onPress={() => router.push(`/order/${order.id}`)} style={({ pressed }) => [styles.row, styles.order, pressed && styles.pressed]}>
            <Text numberOfLines={1} style={[styles.code, styles.orderCode]}>#{order.code ?? order.id.slice(0, 8)}</Text>
            <View style={[styles.product, styles.productCell]}><ProductPicture art={product?.art ?? 'gift'} imageUrl={product?.imageUrl} size={showCustomer ? 44 : 36} /><View style={styles.productName}>{showCustomer && <Text numberOfLines={1} style={styles.orderCode}>{order.customer}</Text>}<Text numberOfLines={1} style={showCustomer ? styles.secondary : styles.text}>{item?.name ?? 'Đơn hàng'}</Text>{order.items.length > 1 && <Text style={styles.secondary}>+{order.items.length - 1} sản phẩm khác</Text>}</View></View>
            <Text style={[styles.value, styles.text]}>{money(orderTotal(order))}</Text>
            <Text style={[styles.time, styles.secondary]}>{dateTime(order.createdAt)}</Text>
            <View style={styles.status}><StatusBadge status={order.status} /></View><ChevronRight size={16} color={colors.muted} style={styles.chevron} />
          </Pressable>;
        })}
      </View>
    </ScrollView>
  </>;
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 18, boxShadow: '0 3px 14px rgba(35, 39, 65, 0.03)' },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.text },
  all: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 4 },
  link: { fontSize: 12, fontWeight: '600', color: colors.primaryInk },
  table: { minWidth: 740, flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12 },
  tableHead: { minHeight: 36, backgroundColor: '#F4F4F8', borderRadius: 5 },
  columnLabel: { fontSize: 11, fontWeight: '600', color: '#585B6C' },
  code: { width: 105 }, product: { flex: 1, minWidth: 160 }, value: { width: 95 }, time: { width: 130 }, status: { width: 107 }, chevron: { width: 16 },
  order: { minHeight: 68, borderBottomWidth: 1, borderBottomColor: '#F0F0F5', paddingVertical: 12 },
  orderCode: { fontSize: 12, fontWeight: '700', color: colors.text },
  productCell: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  productName: { flex: 1, minWidth: 0, gap: 3 },
  mobileOrder: { gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  mobileHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mobileCode: { flex: 1, minWidth: 0 },
  mobileFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  mobileTotal: { fontSize: 14, fontWeight: '700', color: colors.primaryInk, fontVariant: ['tabular-nums'] },
  text: { fontSize: 12, fontWeight: '500', color: colors.text, fontVariant: ['tabular-nums'] },
  secondary: { fontSize: 11, lineHeight: 17, color: colors.muted },
  hint: { fontSize: 11, color: colors.muted, marginBottom: 12 },
  pressed: { backgroundColor: colors.background },
  empty: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16 },
  emptyTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
});
