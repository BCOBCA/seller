import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Field, Page } from '../components/ui';
import { SellerVoucherCard } from '../components/vouchers/SellerVoucherCard';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { useVoucherResource } from '../features/use-vouchers';
import { readVoucherDetail, voucherActionLabel } from '../features/vouchers';
import { api } from '../services/api';
import { colors, dateTime, money, ui } from '../theme';

export default function VoucherDetailScreen() {
  const { shop, user } = useSeller();
  const params = useLocalSearchParams<{ id?: string | string[]; disable?: string | string[] }>();
  const id = queryValue(params.id);
  return <VoucherDetail key={`${user?.id}/${shop.id}/${id}`} storeId={shop.id} id={id} open={queryValue(params.disable) === '1'} />;
}
function VoucherDetail({ storeId, id, open }: { storeId: string; id: string; open: boolean }) {
  const router = useRouter();
  const [page, setPage] = useState(1), [confirm, setConfirm] = useState(open), [reason, setReason] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const pending = useRef(false), active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const prefix = `/seller/stores/${encodeURIComponent(storeId)}/vouchers/${encodeURIComponent(id)}`;
  const state = useVoucherResource(storeId && id ? `${prefix}?page=${page}` : null, readVoucherDetail);
  const voucher = state.data?.voucher;
  const stop = async () => {
    if (pending.current) return;
    if (!reason.trim() || reason.trim().length > 1000) { setError('Nhập lý do, tối đa 1000 ký tự.'); return; }
    pending.current = true; setBusy(true); setError('');
    try { await api.post(`${prefix}/disable`, { reason: reason.trim() }); if (active.current) { setConfirm(false); state.reload(); } }
    catch (e) { if (active.current) setError(e instanceof Error ? e.message : 'Không kết thúc được voucher.'); }
    finally { pending.current = false; if (active.current) setBusy(false); }
  };
  return <Page title="Chi tiết voucher" maxWidth={900} compact back action={<View />}>
    {state.loading && <ActivityIndicator color={colors.primary} />}
    {!!state.error && <><Text style={ui.error}>{state.error}</Text><Button title="Thử lại" onPress={state.reload} /></>}
    {voucher && <>
      <SellerVoucherCard voucher={voucher} onEdit={voucher.canEdit ? () => router.push(`/voucher/new?edit=${id}`) : undefined} onDuplicate={() => router.push(`/voucher/new?copy=${id}`)} onDisable={voucher.status === 'ACTIVE' || voucher.status === 'UPCOMING' ? () => setConfirm(true) : undefined} />
      {!!voucher.description && <Text style={ui.body}>{voucher.description}</Text>}
      <Text style={ui.small}>Đã nhận: {voucher.claimedCount} · Mỗi người tối đa {voucher.perUserLimit} lượt.</Text>
      {!!voucher.disabledReason && <Text style={ui.error}>Lý do kết thúc: {voucher.disabledReason}</Text>}
      <Text style={ui.title}>Lịch sử sử dụng</Text>
      {!state.data?.usages.items.length && <Text style={ui.small}>Chưa có lượt sử dụng.</Text>}
      {state.data?.usages.items.map(use => <View key={use.id} style={{ borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 10, gap: 4 }}><Text style={ui.body}>Giảm {money(use.discountAmount)} · {use.status === 'APPLIED' ? 'Đã giữ / sử dụng' : 'Đã hoàn lượt'}</Text><Text style={ui.small}>{dateTime(use.createdAt)}</Text><Text selectable style={ui.small}>Đơn hàng: {use.orderId}</Text></View>)}
      {(state.data?.usages.totalPages ?? 0) > 1 && <View style={ui.between}><Button secondary title="Trước" disabled={page === 1} onPress={() => setPage(value => value - 1)} /><Text style={ui.small}>{page}/{state.data?.usages.totalPages}</Text><Button secondary title="Sau" disabled={page >= (state.data?.usages.totalPages ?? 1)} onPress={() => setPage(value => value + 1)} /></View>}
      <Text style={ui.title}>Lịch sử quản lý</Text>{state.data?.actions.map((action, index) => <Text key={index} style={ui.small}>{dateTime(action.createdAt)} · {voucherActionLabel(action.action)}{action.reason ? ` · ${action.reason}` : ''}</Text>)}
    </>}
    {confirm && voucher && <Modal transparent visible animationType="fade" onRequestClose={() => { if (!pending.current) setConfirm(false); }}><View style={{ flex: 1, padding: 20, backgroundColor: '#00000066', justifyContent: 'center', alignItems: 'center' }}><View accessibilityViewIsModal style={[ui.card, { width: '100%', maxWidth: 460 }]}>
      <Text style={ui.title}>Kết thúc voucher trước hạn?</Text><Text style={ui.body}>Khách sẽ không thể nhận hoặc áp dụng voucher vào đơn mới. Các đơn đã đặt giữ nguyên số tiền giảm.</Text>
      <Field label="Lý do kết thúc" value={reason} onChangeText={setReason} multiline maxLength={1000} editable={!busy} />
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
      <Button title={busy ? 'Đang xử lý...' : 'Xác nhận kết thúc'} disabled={busy} onPress={() => void stop()} /><Button secondary title="Giữ voucher" disabled={busy} onPress={() => setConfirm(false)} />
    </View></View></Modal>}
  </Page>;
}
