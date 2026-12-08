import React, { useState } from 'react';
import { Link, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, Clock3, ListFilter, ShieldCheck, Wallet } from 'lucide-react-native';
import { Button, Card, Page } from '../components/ui';
import { WalletBalances } from '../components/wallet/WalletBalances';
import { WalletReceipt } from '../components/wallet/WalletReceipt';
import { useSeller } from '../features/store';
import { readWallet, type WalletStatus } from '../features/wallet';
import { useShopFinance } from '../features/use-shop-finance';
import { colors, money, sectionHeading, ui } from '../theme';

const filters = [
  { key: 'ALL', label: 'Tất cả khoản thu', Icon: ListFilter },
  { key: 'PENDING', label: 'Chờ bảo vệ / quyết toán', Icon: Clock3 },
  { key: 'AVAILABLE', label: 'Đã vào số dư', Icon: Wallet },
  { key: 'RETURN_HOLD', label: 'Đang tranh chấp', Icon: ShieldCheck },
  { key: 'PAID', label: 'Đã thanh toán trước đây', Icon: CheckCheck },
] as const;

export default function WalletScreen() {
  const { shop } = useSeller(); const router = useRouter();
  const [status, setStatus] = useState<WalletStatus | 'ALL'>('ALL'); const [page, setPage] = useState(1);
  const [policyOpen, setPolicyOpen] = useState(false);
  const state = useShopFinance(shop.id, `wallet?page=${page}&pageSize=10&status=${status}`, readWallet);
  const summary = state.data?.summary; const entries = state.data?.entries;
  const withdraw = () => router.push('/withdrawals');
  return <Page title="Ví shop" subtitle="Quản lý số dư, khoản thu và các giao dịch của cửa hàng" back compact maxWidth={1200} action={false}>
    <WalletBalances summary={summary} onWithdraw={withdraw} />
    <View style={s.policy}>
      <View style={s.policyTop}><View style={s.policyIcon}><ShieldCheck size={21} color={colors.primaryInk} /></View><View style={s.policyCopy}><Text style={s.policyTitle}>Chính sách giữ tiền 7 ngày</Text><Text style={s.caption}>Sau khi đơn hàng được giao thành công, khoản thu đủ điều kiện sẽ tự cộng vào số dư sau 7 ngày.</Text></View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: policyOpen }} accessibilityLabel={policyOpen ? 'Thu gọn chính sách' : 'Xem chi tiết chính sách'} onPress={() => setPolicyOpen(value => !value)} style={s.policyToggle}><Text style={s.link}>{policyOpen ? 'Thu gọn' : 'Xem chi tiết chính sách'}</Text>{policyOpen ? <ChevronDown size={14} color={colors.primaryInk} /> : <ArrowRight size={14} color={colors.primaryInk} />}</Pressable>
      </View>
      {policyOpen && <View style={s.policyDetails}><Text style={ui.small}>Sau đủ 7 ngày từ khi giao thành công, khoản thu tự cộng vào số dư khả dụng nếu khách đã thanh toán và không có trả hàng hoặc khiếu nại đang xử lý. Không phải chờ GHN chuyển COD về sàn.</Text><Text style={ui.small}>Yêu cầu đang xử lý tiếp tục giữ khoản thu, kể cả khi đã hết 7 ngày. Các khoản đã thanh toán ra ngoài không được tính lại vào số dư ví.</Text><Link href="/return-requests" asChild><Pressable accessibilityRole="link" style={s.policyToggle}><Text style={s.link}>Yêu cầu trả hàng</Text><ChevronRight size={14} color={colors.primaryInk} /></Pressable></Link></View>}
    </View>
    {!!summary && (summary.offsetAmount > 0 || summary.debtBalance > 0) && <View style={s.debt}><Text style={ui.label}>Công nợ và khoản cần cấn trừ</Text><Text style={ui.small}>Dự kiến cấn trừ từ tiền thực nhận: {money(summary.offsetAmount)}. Còn phải thu hồi: {money(summary.debtBalance)}.</Text></View>}
    {summary && <Card><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>{[['Giữ cho yêu cầu rút', summary.reservedBalance], ['Đã rút thành công', summary.paidTotal], ['Tạm giữ do trả hàng / khiếu nại', summary.disputedBalance]].map(([label, value]) => <View key={String(label)} style={{ flex: 1, flexBasis: 200, minWidth: 0, gap: 6 }}><Text style={ui.small}>{label}</Text><Text style={ui.label}>{money(Number(value))}</Text></View>)}</View></Card>}
    <View style={s.tabs}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabContent}>{filters.map(({ key, label, Icon }) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: status === key }} onPress={() => { setStatus(key); setPage(1); }} style={[s.tab, status === key && s.activeTab]}><Icon size={15} color={status === key ? 'white' : colors.muted} /><Text style={[s.tabLabel, status === key && s.activeLabel]}>{label}</Text></Pressable>)}</ScrollView></View>
    {state.loading ? <Card><ActivityIndicator color={colors.primary} /><Text style={ui.small}>Đang tải ví…</Text></Card> : state.error ? <Card><Text accessibilityRole="alert" style={ui.error}>{state.error}</Text><Button compact secondary title="Thử lại" onPress={state.retry} /></Card> : entries && <Card style={s.receipts}>
      <View style={s.tableHeader}><Text {...sectionHeading} style={s.tableTitle}>Khoản thu từ đơn hàng</Text><Text style={s.caption}>{entries.totalItems} khoản thu</Text></View>
      {!entries.items.length && <View style={s.empty}><Wallet size={30} color={colors.muted} /><Text style={ui.label}>Chưa có khoản thu phù hợp</Text><Text style={[ui.small, s.emptyText]}>Đơn hoàn tất và đã xác nhận thanh toán sẽ xuất hiện tại đây.</Text></View>}
      {entries.items.map(entry => <WalletReceipt key={entry.id} entry={entry} onPress={() => router.push(`/order/${entry.orderId}`)} />)}
      <View style={s.pagination}><Text style={s.caption}>Hiển thị {entries.totalItems ? (entries.page - 1) * entries.pageSize + 1 : 0} – {Math.min(entries.page * entries.pageSize, entries.totalItems)} / {entries.totalItems} khoản thu</Text><View style={s.pageControls}><Pressable accessibilityRole="button" accessibilityLabel="Trang trước" accessibilityState={{ disabled: entries.page <= 1 }} disabled={entries.page <= 1} onPress={() => setPage(value => value - 1)} style={[s.pageButton, entries.page <= 1 && s.disabled]}><ChevronLeft size={16} color={colors.muted} /></Pressable><Text style={s.currentPage}>{entries.page}</Text><Text style={s.caption}>/ {Math.max(1, Math.ceil(entries.totalItems / entries.pageSize))}</Text><Pressable accessibilityRole="button" accessibilityLabel="Trang sau" accessibilityState={{ disabled: entries.page * entries.pageSize >= entries.totalItems }} disabled={entries.page * entries.pageSize >= entries.totalItems} onPress={() => setPage(value => value + 1)} style={[s.pageButton, entries.page * entries.pageSize >= entries.totalItems && s.disabled]}><ChevronRight size={16} color={colors.muted} /></Pressable></View></View>
    </Card>}
  </Page>;
}

const s = StyleSheet.create({
  policy: { borderRadius: 10, borderWidth: 1, borderColor: '#F5DCE0', backgroundColor: '#FFF3F4', paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  policyTop: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  policyIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFE5E8' },
  policyCopy: { flex: 1, minWidth: 180, gap: 3 }, policyTitle: { color: colors.text, fontSize: 12, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 11, lineHeight: 17 }, policyToggle: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 5 },
  link: { color: colors.primaryInk, fontSize: 11, fontWeight: '600' }, policyDetails: { gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F5DCE0' },
  debt: { gap: 5, padding: 12, backgroundColor: colors.amberSoft, borderRadius: 8 },
  tabs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 6 }, tabContent: { gap: 6, flexGrow: 1 },
  tab: { flexGrow: 1, minHeight: 40, borderRadius: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, gap: 7 },
  activeTab: { backgroundColor: '#DC2935' }, tabLabel: { fontSize: 11, fontWeight: '600', color: colors.muted }, activeLabel: { color: 'white' },
  receipts: { paddingHorizontal: 16, gap: 0 }, tableHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 8, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  tableTitle: { fontSize: 14, color: colors.text, fontWeight: '700' }, empty: { alignItems: 'center', gap: 10, paddingVertical: 32 }, emptyText: { textAlign: 'center' },
  pagination: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 14, paddingBottom: 2 },
  pageControls: { flexDirection: 'row', alignItems: 'center', gap: 8 }, pageButton: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 6 },
  disabled: { opacity: 0.4 }, currentPage: { backgroundColor: colors.primaryAction, color: 'white', fontSize: 12, lineHeight: 36, minWidth: 32, textAlign: 'center', borderRadius: 6, overflow: 'hidden', fontWeight: '700' },
});
