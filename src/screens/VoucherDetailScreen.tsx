import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Field, Page } from '../components/ui';
import { VoucherDetailActions, VoucherDetailView } from '../components/vouchers/VoucherDetailView';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { useVoucherResource } from '../features/use-vouchers';
import { readVoucherDetail } from '../features/vouchers';
import { api } from '../services/api';
import { colors, ui } from '../theme';

export default function VoucherDetailScreen() {
  const { shop, user } = useSeller();
  const params = useLocalSearchParams<{ id?: string | string[]; disable?: string | string[] }>();
  const id = queryValue(params.id);
  return <VoucherDetail key={`${user?.id}/${shop.id}/${id}`} storeId={shop.id} id={id} open={queryValue(params.disable) === '1'} />;
}
function VoucherDetail({ storeId, id, open }: { storeId: string; id: string; open: boolean }) {
  const router = useRouter(), { products } = useSeller();
  const [copied, setCopied] = useState(false), [copyError, setCopyError] = useState('');
  const [page, setPage] = useState(1), [confirm, setConfirm] = useState(open), [reason, setReason] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const pending = useRef(false), active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const prefix = `/seller/stores/${encodeURIComponent(storeId)}/vouchers/${encodeURIComponent(id)}`;
  const state = useVoucherResource(storeId && id ? `${prefix}?page=${page}` : null, readVoucherDetail);
  const voucher = state.data?.voucher;
  const canCopy = Platform.OS === 'web' && typeof navigator !== 'undefined' && !!navigator.clipboard;
  const copyCode = async () => {
    if (!voucher || !canCopy) return;
    try { await navigator.clipboard.writeText(voucher.code); if (active.current) { setCopied(true); setCopyError(''); } }
    catch { if (active.current) setCopyError('Không sao chép được mã. Bạn có thể chọn mã để sao chép.'); }
  };
  const stop = async () => {
    if (pending.current) return;
    if (!reason.trim() || reason.trim().length > 1000) { setError('Nhập lý do, tối đa 1000 ký tự.'); return; }
    pending.current = true; setBusy(true); setError('');
    try { await api.post(`${prefix}/disable`, { reason: reason.trim() }); if (active.current) { setConfirm(false); state.reload(); } }
    catch (e) { if (active.current) setError(e instanceof Error ? e.message : 'Không kết thúc được voucher.'); }
    finally { pending.current = false; if (active.current) setBusy(false); }
  };
  return <Page title="Chi tiết voucher" maxWidth={1200} titleStyle={Platform.OS === 'web' ? { outlineWidth: 0, outlineStyle: 'solid' } : undefined} compact back action={voucher ? <VoucherDetailActions voucher={voucher} onDuplicate={() => router.push(`/voucher/new?copy=${id}`)} onEdit={() => router.push(`/voucher/new?edit=${id}`)} onDisable={() => setConfirm(true)} /> : <View />}>
    {state.loading && <ActivityIndicator color={colors.primary} />}
    {!!state.error && <><Text style={ui.error}>{state.error}</Text><Button title="Thử lại" onPress={state.reload} /></>}
    {state.data && <VoucherDetailView detail={state.data} products={products} page={page} onPageChange={setPage} onCopy={canCopy ? () => void copyCode() : undefined} copied={copied} copyError={copyError} />}
    {confirm && voucher && <Modal transparent visible animationType="fade" onRequestClose={() => { if (!pending.current) setConfirm(false); }}><View style={{ flex: 1, padding: 20, backgroundColor: '#00000066', justifyContent: 'center', alignItems: 'center' }}><View accessibilityViewIsModal style={[ui.card, { width: '100%', maxWidth: 460 }]}>
      <Text style={ui.title}>Kết thúc voucher trước hạn?</Text><Text style={ui.body}>Khách sẽ không thể nhận hoặc áp dụng voucher vào đơn mới. Các đơn đã đặt giữ nguyên số tiền giảm.</Text>
      <Field label="Lý do kết thúc" value={reason} onChangeText={setReason} multiline maxLength={1000} editable={!busy} />
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
      <Button title={busy ? 'Đang xử lý...' : 'Xác nhận kết thúc'} disabled={busy} onPress={() => void stop()} /><Button secondary title="Giữ voucher" disabled={busy} onPress={() => setConfirm(false)} />
    </View></View></Modal>}
  </Page>;
}
