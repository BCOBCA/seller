import React, { useCallback, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Card, Chips, EmptyState, Page, SearchField } from '../components/ui';
import { OrdersTable } from '../components/dashboard/RecentOrders';
import { filterOrders, queryValue, statusLabels } from '../features/model';
import type { OrderStatus } from '../features/model';
import { useSeller } from '../features/store';
import { ui } from '../theme';

type Filter = OrderStatus | 'all' | 'returned';
const options: { key: Filter; label: string }[] = [{ key: 'all', label: 'Tất cả' }, { key: 'returned', label: 'Hủy / Trả hàng' }, ...Object.entries(statusLabels).map(([key, label]) => ({ key: key as OrderStatus, label }))];

export default function OrdersScreen() {
  const { width } = useWindowDimensions();
  const { orders, products } = useSeller();
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string | string[] }>();
  const status = options.find(option => option.key === queryValue(params.status))?.key ?? 'all';
  const [query, setQuery] = useState('');
  useFocusEffect(useCallback(() => { setQuery(''); }, [setQuery]));
  const visible = filterOrders(orders, query, status);

  return <Page title="Đơn hàng" showHeader={false} maxWidth={1280}>
    <SearchField value={query} onChangeText={setQuery} placeholder="Tìm mã đơn hoặc tên khách hàng" />
    <Chips options={options} value={status} compact={width < 1024} mouseDrag={width >= 1024} onChange={value => router.setParams({ status: value })} />
    <View style={[ui.between, { flexWrap: 'wrap' }]}><Text style={ui.small}>{visible.length} đơn hàng · {options.find(option => option.key === status)?.label}</Text><Text style={ui.small}>Thanh toán COD</Text></View>
    {visible.length === 0 && <EmptyState />}
    {visible.length > 0 && <Card><OrdersTable orders={visible} products={products} showCustomer /></Card>}
  </Page>;
}
