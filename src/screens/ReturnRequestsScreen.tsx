import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import { Button, Card, Chips, Page } from '../components/ui';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { readReturns, returnStatusLabels } from '../features/wallet';
import { useShopFinance } from '../features/use-shop-finance';
import { colors, dateTime, money, ui } from '../theme';

export default function ReturnRequestsScreen() {
  const { shop } = useSeller(); const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string | string[] }>(); const orderId = queryValue(params.orderId);
  const [page,setPage] = useState(1); const [status,setStatus] = useState('ALL');
  const state = useShopFinance(shop.id,`returns?page=${page}&pageSize=10&status=${status}${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}`,readReturns);
  const data = state.data;
  return <Page title="Yêu cầu trả hàng" subtitle={orderId ? 'Yêu cầu liên quan đến đơn hàng đã chọn.' : `Theo dõi yêu cầu từ khách hàng của ${shop.name}.`} back compact maxWidth={1080} action={<Button compact secondary title="Làm mới" onPress={state.retry} icon={<RotateCcw size={14} color={colors.primaryInk} />} />}>
    <Card><Text style={ui.body}>Khách hàng được gửi yêu cầu trả hàng trong 7 ngày kể từ khi giao thành công.</Text><Text style={ui.small}>Yêu cầu đã gửi vẫn được theo dõi sau thời hạn này. Khoản tiền liên quan được giữ lại cho đến khi có kết quả xử lý. Bộ phận vận hành xét duyệt và xác nhận hoàn tiền thực tế.</Text></Card>
    <Chips compact options={[{ key: 'ALL',label: 'Tất cả' },...Object.entries(returnStatusLabels).map(([key,label]) => ({ key,label }))]} value={status} onChange={value => { setStatus(value);setPage(1); }} />
    {state.loading ? <Card><ActivityIndicator color={colors.primary} /><Text style={ui.small}>Đang tải yêu cầu trả hàng…</Text></Card> : state.error ? <Card><Text accessibilityRole="alert" style={ui.error}>{state.error}</Text><Button compact title="Thử lại" secondary onPress={state.retry} /></Card> : data && <Card>{!data.items.length && <Text style={ui.small}>Chưa có yêu cầu trả hàng phù hợp.</Text>}{data.items.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Xem đơn trả hàng ${item.orderCode}`} onPress={() => router.push(`/return-request/${item.id}`)} style={s.row}><View style={s.heading}><Text style={ui.label}>{item.orderCode}</Text><Text style={[s.badge,{ color: item.status === 'COMPLETED' ? colors.green : colors.primaryInk }]}>{returnStatusLabels[item.status]}</Text></View><Text style={ui.body}>{item.reason}</Text><View style={s.heading}><Text style={ui.small}>Số tiền yêu cầu hoàn</Text><Text style={s.amount}>{money(item.amount)}</Text></View><Text style={ui.small}>Gửi lúc: {dateTime(item.createdAt)}</Text>{item.deliveredAt && <Text style={ui.small}>Giao thành công: {dateTime(item.deliveredAt)}</Text>}{item.returnDeadline && <Text style={ui.small}>Hạn gửi yêu cầu: {dateTime(item.returnDeadline)}</Text>}</Pressable>)}<View style={s.pagination}><Button compact secondary title="Trang trước" disabled={data.page <= 1} onPress={() => setPage(value => value-1)} /><Text style={ui.small}>{data.page} / {Math.max(1,Math.ceil(data.totalItems/data.pageSize))}</Text><Button compact secondary title="Trang sau" disabled={data.page*data.pageSize >= data.totalItems} onPress={() => setPage(value => value+1)} /></View></Card>}
  </Page>;
}
const s = StyleSheet.create({ row: { paddingVertical: 16,gap: 10,borderBottomWidth: 1,borderBottomColor: colors.border },heading: { flexDirection: 'row',flexWrap: 'wrap',justifyContent: 'space-between',alignItems: 'center',gap: 12 },badge: { fontSize: 11,fontWeight: '600',paddingVertical: 5,paddingHorizontal: 8,backgroundColor: colors.primarySoft,borderRadius: 6 },amount: { fontSize: 15,fontWeight: '700',color: colors.primaryInk },pagination: { flexDirection: 'row',flexWrap: 'wrap',justifyContent: 'space-between',alignItems: 'center',gap: 10,paddingTop: 12 } });
