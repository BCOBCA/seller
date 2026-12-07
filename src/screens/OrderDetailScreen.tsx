import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Page } from '../components/ui';
import { OrderDetailView } from '../components/orders/OrderDetailView';
import { OrderPrintButton } from '../components/orders/OrderPrintButton';
import { CancelOrderForm } from '../components/orders/CancelOrderForm';
import { queryValue } from '../features/model';
import { useOrderDetail } from '../features/use-order-detail';
import { useSeller } from '../features/store';
import { colors, ui } from '../theme';
import type { OrderStatus } from '../features/model';
import { readReturnWindow, returnWindowVisible } from '../features/wallet';
import { useShopFinance } from '../features/use-shop-finance';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { shop, advanceOrder, canUpdateOrders } = useSeller();
  const router = useRouter();
  const state = useOrderDetail(shop.id, queryValue(id));
  const returnWindow = useShopFinance(state.order ? shop.id : '',`orders/${encodeURIComponent(queryValue(id))}/return-window`,readReturnWindow);
  useEffect(() => {
    const window = returnWindow.data;
    if (!window?.returnDeadline || window.hasReturnRequest) return;
    const remaining = Date.parse(window.returnDeadline)-Date.parse(window.serverTime);
    if (remaining <= 0) return;
    const timer = setTimeout(returnWindow.retry,remaining);
    return () => clearTimeout(timer);
  },[returnWindow.data,returnWindow.retry]);
  const key = `${shop.id}/${queryValue(id)}`;
  const currentKey = useRef(key);
  useEffect(() => { currentKey.current = key; return () => { currentKey.current = ''; }; }, [key]);
  const pending = useRef<string | null>(null);
  const [feedback, setFeedback] = useState<{ key: string; pending?: boolean; error?: string; success?: boolean }>();
  const [cancellationOpen, setCancellationOpen] = useState(false);
  const advance = async (status: OrderStatus, reason?: string) => {
    if (!state.order || !canUpdateOrders || pending.current === key) return;
    pending.current = key;
    setFeedback({ key, pending: true });
    try {
      if (status === 'cancelled') await advanceOrder(state.order.id, status, reason);
      else await advanceOrder(state.order.id, status);
      if (currentKey.current !== key) return;
      setFeedback({ key, success: true });
      setCancellationOpen(false);
      state.retry();
    } catch (reason) {
      if (currentKey.current === key) setFeedback({ key, error: reason instanceof Error ? reason.message : 'Không thể cập nhật đơn hàng. Vui lòng thử lại.' });
    } finally { if (pending.current === key) pending.current = null; }
  };
  const visibleFeedback = feedback?.key === key ? feedback : undefined;
  const next = canUpdateOrders && state.order?.status === 'pending' ? 'ready_to_ship' : null;
  const canCancel = !!next && !!state.order && ['UNPAID','PAID'].includes(state.order.paymentStatus);
  const headerAction = state.order ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 }}>
    {returnWindow.data && returnWindowVisible(returnWindow.data) && <Button compact secondary title="Yêu cầu trả hàng" onPress={() => router.push({ pathname: '/return-requests',params: { orderId: queryValue(id) } })} />}
    <OrderPrintButton key={key} order={state.order} shop={shop} disabled={visibleFeedback?.pending} />
    {canCancel && <Button compact secondary disabled={visibleFeedback?.pending || state.loading} title="Hủy đơn hàng" onPress={() => setCancellationOpen(true)} />}
    {next && <Button compact disabled={visibleFeedback?.pending} title={visibleFeedback?.pending ? 'Đang cập nhật…' : 'Xác nhận đơn hàng'} onPress={() => advance(next)} />}
  </View> : undefined;
  return <Page title="Chi tiết đơn hàng" subtitle={state.order ? `#${state.order.code ?? state.order.id}` : undefined} back compact maxWidth={1080} headerAction={headerAction} action={<View />}>
    {canCancel && cancellationOpen && <CancelOrderForm key={key} busy={visibleFeedback?.pending} error={visibleFeedback?.error} onDismiss={() => { if (!visibleFeedback?.pending) setCancellationOpen(false); }} onSubmit={reason => { void advance('cancelled', reason); }} />}
    {visibleFeedback?.error && !(canCancel && cancellationOpen) && <Text accessibilityRole="alert" style={ui.error}>{visibleFeedback.error}</Text>}
    {visibleFeedback?.success && <Text accessibilityLiveRegion="polite" style={ui.small}>Đã cập nhật trạng thái đơn hàng.</Text>}
    {state.loading ? <Card style={{ padding: 10, gap: 8, borderRadius: 8 }}><ActivityIndicator color={colors.primary} /><Text style={ui.small}>Đang tải chi tiết đơn hàng…</Text></Card>
      : state.order ? <OrderDetailView order={state.order} />
        : <Card style={{ padding: 10, gap: 8, borderRadius: 8 }}><Text style={ui.title}>{state.status === 404 ? 'Không tìm thấy đơn hàng' : 'Chưa tải được đơn hàng'}</Text><Text accessibilityRole="alert" style={ui.error}>{state.error ?? 'Vui lòng chọn đơn hàng của cửa hàng.'}</Text><Button compact title="Thử lại" secondary onPress={state.retry} /></Card>}
  </Page>;
}
