import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Clock3, Send } from 'lucide-react-native';
import { Button, Card, Page } from '../components/ui';
import { ShopWithdrawalForm } from '../components/wallet/ShopWithdrawalForm';
import { ShopWithdrawalHistory } from '../components/wallet/ShopWithdrawalHistory';
import { useSeller } from '../features/store';
import { useShopFinance } from '../features/use-shop-finance';
import { readWallet } from '../features/wallet';
import { readFinanceSettings, readWithdrawals } from '../features/after-sales';
import { shopWithdrawalQuote, shopWithdrawalResultUnknown, validateShopRecipient, type ShopRecipient } from '../features/shop-withdrawal';
import { api } from '../services/api';
import { colors, money, ui } from '../theme';

type Attempt = { key: string; payload: ShopRecipient & { amount: number; expectedConfigurationRevision: string } };
export default function ShopWithdrawalsScreen() {
  const { shop } = useSeller();
  return <ShopWithdrawals key={shop.id} shopId={shop.id} shopName={shop.name} />;
}
function ShopWithdrawals({ shopId, shopName }: { shopId: string; shopName: string }) {
  const [page, setPage] = useState(1), [tab, setTab] = useState<'request' | 'history'>('request');
  const wallet = useShopFinance(shopId, 'wallet?page=1&pageSize=1', readWallet);
  const settings = useShopFinance(shopId, 'finance-settings', readFinanceSettings);
  const history = useShopFinance(shopId, `withdrawals?page=${page}&pageSize=10`, readWithdrawals);
  const [amount, setAmount] = useState(''), [recipient, setRecipient] = useState<ShopRecipient>({ bankName: '', accountNumber: '', accountHolder: '' });
  const [error, setError] = useState(''), [success, setSuccess] = useState<number | null>(null), [saving, setSaving] = useState(false), [uncertain, setUncertain] = useState(false);
  const pending = useRef(false), attempt = useRef<Attempt | null>(null);
  const quote = shopWithdrawalQuote(amount, wallet.data?.summary.availableBalance, settings.data);
  const refresh = () => { wallet.retry(); settings.retry(); history.retry(); };
  const disabled = saving || uncertain;
  const submitDisabled = saving || (!uncertain && (!!quote.error || !!validateShopRecipient(recipient) || !!wallet.error || !!settings.error));
  const editAmount = (value: string) => { if (disabled) return; setAmount(value); setError(''); attempt.current = null; };
  const editRecipient = (value: Partial<ShopRecipient>) => { if (disabled) return; setRecipient(old => ({ ...old, ...value })); setError(''); attempt.current = null; };
  const submit = async () => {
    if (pending.current || submitDisabled) return;
    if (!uncertain) {
      const problem = quote.error || validateShopRecipient(recipient);
      if (problem || !settings.data) { setError(problem ?? 'Chờ tải cấu hình.'); return; }
      attempt.current = { key: `shop-withdraw-${Date.now()}-${Math.random().toString(36).slice(2)}`, payload: { amount: quote.amount, bankName: recipient.bankName.trim(), accountNumber: recipient.accountNumber.trim(), accountHolder: recipient.accountHolder.trim(), expectedConfigurationRevision: settings.data.revision } };
    }
    const current = attempt.current;
    if (!current) return;
    pending.current = true; setSaving(true); setError('');
    try {
      await api.post(`/seller/stores/${encodeURIComponent(shopId)}/withdrawals`, current.payload, current.key);
      setSuccess(current.payload.amount); setUncertain(false); attempt.current = null; setAmount(''); setRecipient(old => ({ ...old, accountNumber: '', accountHolder: '' })); refresh();
    } catch (e) {
      const unknown = shopWithdrawalResultUnknown(e); setUncertain(unknown);
      setError(e instanceof Error ? e.message : 'Chưa gửi được yêu cầu rút tiền.');
      if (!unknown) { attempt.current = null; refresh(); }
    } finally { pending.current = false; setSaving(false); }
  };
  return <Page title="Yêu cầu rút tiền" subtitle={shopName} back compact maxWidth={680} action={<Button compact secondary title="Làm mới" onPress={refresh} />}>
    <View style={s.tabs}>{([{ key: 'request', label: 'Yêu cầu rút tiền', Icon: Send }, { key: 'history', label: 'Lịch sử yêu cầu', Icon: Clock3 }] as const).map(({ key, label, Icon }) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: tab === key }} onPress={() => setTab(key)} style={[s.tab, tab === key && s.activeTab]}><Icon size={16} color={tab === key ? colors.primaryInk : colors.muted} /><Text style={[s.tabLabel, tab === key && { color: colors.primaryInk }]}>{label}</Text></Pressable>)}</View>
    <Card style={s.card}>{tab === 'history' ? <ShopWithdrawalHistory data={history.data} loading={history.loading} error={history.error} retry={history.retry} page={page} onPage={setPage} /> : success !== null ? <View style={s.success}><CheckCircle2 size={42} color={colors.green} /><Text accessibilityRole="header" style={ui.title}>Đã gửi yêu cầu rút tiền</Text><Text style={ui.body}>Số tiền yêu cầu: {money(success)}</Text><Text style={[ui.small, { textAlign: 'center' }]}>Tiền đã được tạm giữ. Admin sẽ kiểm tra thông tin và ghi nhận giao dịch sau khi chuyển khoản thành công.</Text><Button title="Xem lịch sử yêu cầu" onPress={() => setTab('history')} /><Button secondary title="Tạo yêu cầu mới" onPress={() => { setSuccess(null); refresh(); }} /></View> : <>
      {(wallet.error || settings.error) && <View style={{ gap: 8 }}><Text accessibilityRole="alert" style={ui.error}>{wallet.error || settings.error}</Text><Button compact secondary title="Tải lại số dư và hạn mức" onPress={refresh} /></View>}
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
      <ShopWithdrawalForm summary={wallet.data?.summary} settings={settings.data} amount={amount} recipient={recipient} quote={quote} disabled={disabled} submitDisabled={submitDisabled} saving={saving} uncertain={uncertain} onAmount={editAmount} onRecipient={editRecipient} onSubmit={() => void submit()} />
    </>}</Card>
  </Page>;
}
const s = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 7, paddingHorizontal: 8 }, activeTab: { backgroundColor: '#FFF0F3' },
  tabLabel: { color: colors.muted, fontSize: 12, fontWeight: '600', flexShrink: 1 }, card: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 14, borderRadius: 14, gap: 12 },
  success: { gap: 14, alignItems: 'center', paddingVertical: 20 },
});
