import React, { useState } from 'react';
import { ActivityIndicator, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Chips, Page, SearchField } from '../components/ui';
import { SellerVoucherCard } from '../components/vouchers/SellerVoucherCard';
import { useSeller } from '../features/store';
import { useVoucherResource } from '../features/use-vouchers';
import { readVoucherPage, voucherTabs } from '../features/vouchers';
import { colors, ui } from '../theme';

export default function VouchersScreen() {
  const { shop, user } = useSeller();
  return <VoucherList key={`${user?.id}/${shop.id}`} storeId={shop.id} />;
}
function VoucherList({ storeId }: { storeId: string }) {
  const router = useRouter(), { width } = useWindowDimensions();
  const [status, setStatus] = useState('ALL'), [search, setSearch] = useState(''), [page, setPage] = useState(1);
  const state = useVoucherResource(storeId ? `/seller/stores/${encodeURIComponent(storeId)}/vouchers?page=${page}&pageSize=20&status=${status}&search=${encodeURIComponent(search.trim())}` : null, readVoucherPage);
  return <Page title="Mã giảm giá của Shop" subtitle="Tạo và quản lý ưu đãi dành cho khách hàng" maxWidth={1180} compact back action={<Button compact title="+ Tạo voucher" onPress={() => router.push('/voucher/new')} />}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{[{ label: 'Đang diễn ra', value: state.data?.statistics.active }, { label: 'Sắp diễn ra', value: state.data?.statistics.upcoming }, { label: 'Tổng lượt đã dùng', value: state.data?.statistics.used }].map(item => <View key={item.label} style={{ flex: 1, minWidth: 100, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 6 }}><Text style={ui.small}>{item.label}</Text><Text style={ui.title}>{item.value ?? '—'}</Text></View>)}</View>
    <SearchField value={search} onChangeText={value => { setSearch(value); setPage(1); }} placeholder="Tìm theo tên hoặc mã voucher" />
    <Chips options={voucherTabs} value={status} onChange={value => { setStatus(value); setPage(1); }} compact />
    {state.loading && <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải voucher" />}
    {!!state.error && <><Text accessibilityRole="alert" style={ui.error}>{state.error}</Text><Button secondary title="Thử lại" onPress={state.reload} /></>}
    {!state.loading && !state.error && !state.data?.vouchers.items.length && <Text style={ui.small}>Chưa có voucher trong mục này. Tạo voucher để bắt đầu chương trình của shop.</Text>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{state.data?.vouchers.items.map(v => <View key={v.id} style={{ width: width >= 1000 ? '32%' : width >= 700 ? '48%' : '100%' }}><SellerVoucherCard voucher={v}
      onDetails={() => router.push(`/voucher/${v.id}`)} onEdit={v.canEdit ? () => router.push(`/voucher/new?edit=${v.id}`) : undefined}
      onDuplicate={() => router.push(`/voucher/new?copy=${v.id}`)} onDisable={v.status === 'ACTIVE' || v.status === 'UPCOMING' ? () => router.push(`/voucher/${v.id}?disable=1`) : undefined} /></View>)}</View>
    {(state.data?.vouchers.totalPages ?? 0) > 1 && <View style={ui.between}><Button secondary title="Trước" disabled={page === 1} onPress={() => setPage(p => p - 1)} /><Text style={ui.small}>{page}/{state.data?.vouchers.totalPages}</Text><Button secondary title="Sau" disabled={page >= (state.data?.vouchers.totalPages ?? 1)} onPress={() => setPage(p => p + 1)} /></View>}
  </Page>;
}
