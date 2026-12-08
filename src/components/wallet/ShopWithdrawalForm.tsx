import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Building2, CircleHelp, ClipboardList, Coins, Send, Wallet } from 'lucide-react-native';
import type { FinanceSettings } from '../../features/after-sales';
import type { ShopWallet } from '../../features/wallet';
import type { ShopRecipient, shopWithdrawalQuote } from '../../features/shop-withdrawal';
import { colors, money, sectionHeading, ui } from '../../theme';
import { Field } from '../ui';
import { BankPicker } from './BankPicker';

type Props = {
  summary?: ShopWallet['summary']; settings?: FinanceSettings; amount: string; recipient: ShopRecipient;
  quote: ReturnType<typeof shopWithdrawalQuote>; disabled: boolean; submitDisabled: boolean; saving: boolean; uncertain: boolean;
  onAmount: (value: string) => void; onRecipient: (value: Partial<ShopRecipient>) => void; onSubmit: () => void;
};
export function ShopWithdrawalForm(p: Props) {
  const [explain, setExplain] = useState(false);
  const allDisabled = p.disabled || p.quote.withdrawable === null || !p.settings || p.quote.withdrawable < p.settings.minimumWithdrawal;
  return <View style={s.form}>
    <View style={s.balanceStrip}><View style={s.walletIcon}><Wallet size={22} color={colors.primary} /></View><View style={s.balanceColumn}><Text style={s.small}>Số dư khả dụng</Text><Text style={[s.balance, s.red]}>{p.summary ? money(p.summary.availableBalance) : '—'}</Text></View><View style={s.separator} /><View style={s.balanceColumn}><View style={s.inline}><Text style={[s.small, { flexShrink: 1 }]}>Số tiền có thể rút</Text><Pressable accessibilityRole="button" accessibilityLabel="Giải thích số tiền có thể rút" accessibilityState={{ expanded: explain }} hitSlop={8} onPress={() => setExplain(value => !value)}><CircleHelp size={14} color={colors.muted} /></Pressable></View><Text style={s.balance}>{p.quote.withdrawable === null ? '—' : money(p.quote.withdrawable)}</Text><Pressable accessibilityRole="button" accessibilityLabel="Rút toàn bộ" accessibilityState={{ disabled: allDisabled }} disabled={allDisabled} onPress={() => p.onAmount(String(p.quote.withdrawable))} style={[s.all, allDisabled && s.disabled]}><Text style={s.link}>Rút toàn bộ</Text></Pressable></View></View>
    <Text style={s.note}>Đang giữ cho yêu cầu rút tiền: {p.summary ? money(p.summary.reservedBalance) : '—'}. Khoản này đã được trừ khỏi số dư khả dụng và được trả lại nếu yêu cầu bị từ chối hoặc chuyển thất bại.</Text>
    {explain && <Text style={s.note}>Số tiền có thể rút là số dư khả dụng trong hạn mức mỗi lần rút. Tiền chờ quyết toán và khoản đang giữ chưa thể rút; công nợ đã được tính trong số dư khả dụng.</Text>}
    <View style={s.section}><View style={s.heading}><Coins size={21} color={colors.primary} /><Text {...sectionHeading} style={s.title}>Số tiền rút</Text></View><View style={s.amountInput}><TextInput accessibilityLabel="Số tiền rút" placeholder="Nhập số tiền muốn rút" placeholderTextColor={colors.muted} value={p.amount} onChangeText={p.onAmount} editable={!p.disabled} inputMode="decimal" keyboardType="decimal-pad" maxLength={18} style={s.input} /><Text style={ui.label}>VNĐ</Text></View><Text style={s.note}>{p.settings ? `Tối thiểu: ${money(p.settings.minimumWithdrawal)}  |  Tối đa: ${money(p.settings.maximumWithdrawal)} mỗi lần` : 'Đang tải hạn mức rút tiền…'}</Text>{!!p.amount && !!p.quote.error && <Text accessibilityRole="alert" style={ui.error}>{p.quote.error}</Text>}</View>
    <View style={s.section}><View style={s.heading}><Building2 size={22} color={colors.primary} /><Text {...sectionHeading} style={s.title}>Ngân hàng thụ hưởng</Text></View><Text style={s.note}>Kiểm tra chính xác thông tin tài khoản để nhận tiền.</Text><View style={s.bankForm}><View style={s.section}><Text style={s.small}>Ngân hàng</Text><BankPicker value={p.recipient.bankName} disabled={p.disabled} onChange={bankName => p.onRecipient({ bankName })} /></View><Field compact label="Số tài khoản" value={p.recipient.accountNumber} onChangeText={accountNumber => p.onRecipient({ accountNumber })} editable={!p.disabled} keyboardType="number-pad" inputMode="numeric" maxLength={34} autoCorrect={false} placeholder="Nhập số tài khoản nhận tiền" /><Field compact label="Tên chủ tài khoản" value={p.recipient.accountHolder} onChangeText={accountHolder => p.onRecipient({ accountHolder })} editable={!p.disabled} maxLength={150} autoCorrect={false} autoCapitalize="characters" placeholder="Họ và tên chủ tài khoản" /></View></View>
    <View style={s.summary}><View style={s.heading}><ClipboardList size={21} color={colors.primary} /><Text {...sectionHeading} style={s.title}>Tóm tắt yêu cầu</Text></View><View style={s.between}><Text style={s.body}>Số tiền rút</Text><Text style={s.value}>{money(p.quote.amount)}</Text></View><View style={s.between}><Text style={s.body}>Phí rút tiền</Text><Text style={s.value}>Không thu phí riêng</Text></View><View style={s.rule} /><View style={s.between}><Text style={[s.body, { fontWeight: '700' }]}>Dự kiến thực nhận</Text><Text style={[s.balance, s.red]}>{money(p.quote.amount)}</Text></View><Text style={s.note}>Số tiền thực chuyển và chênh lệch làm tròn, nếu có, được ghi rõ trong lịch sử khi hoàn thành.</Text></View>
    {p.uncertain && <Text accessibilityRole="alert" style={s.note}>Chưa xác định kết quả gửi. Thông tin tạm khóa; thử lại để kiểm tra cùng yêu cầu, tránh tạo yêu cầu trùng.</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Gửi yêu cầu rút tiền" accessibilityState={{ disabled: p.submitDisabled, busy: p.saving }} disabled={p.submitDisabled} onPress={p.onSubmit} style={({ pressed }) => [s.submit, (p.submitDisabled || pressed) && s.disabled]}><Send size={18} color="white" /><Text style={s.submitText}>{p.saving ? 'Đang gửi…' : p.uncertain ? 'Thử lại yêu cầu' : 'Gửi yêu cầu rút tiền'}</Text></Pressable>
    <Text style={[s.note, { textAlign: 'center' }]}>Yêu cầu được admin kiểm tra và chuyển khoản. Gửi yêu cầu chưa phải là chuyển tiền thành công.</Text>
  </View>;
}
const s = StyleSheet.create({
  form: { gap: 14 }, balanceStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: '#FFF2F4', borderRadius: 10 },
  walletIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  balanceColumn: { flex: 1, minWidth: 0, gap: 4 }, separator: { height: 50, width: 1, backgroundColor: '#EDDEE2' }, inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  small: { color: colors.text, fontSize: 11, lineHeight: 16 }, balance: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '800', fontVariant: ['tabular-nums'], flexShrink: 1 }, red: { color: colors.primaryInk },
  all: { minHeight: 30, alignSelf: 'flex-start', justifyContent: 'center' }, link: { color: colors.primaryInk, fontSize: 11, fontWeight: '600' }, note: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  section: { gap: 8 }, heading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, title: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  amountInput: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#D8D8E3', borderRadius: 9, paddingHorizontal: 12 }, input: { minWidth: 0, flex: 1, minHeight: 44, color: colors.text, fontSize: 13 },
  bankForm: { padding: 12, gap: 12, backgroundColor: '#FFFAFB', borderWidth: 1, borderColor: '#F0DCE0', borderRadius: 10 }, summary: { padding: 12, gap: 10, backgroundColor: '#FFF2F5', borderRadius: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, body: { fontSize: 13, lineHeight: 19, color: colors.text, flexShrink: 1 }, value: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: colors.text, flexShrink: 1, textAlign: 'right' },
  rule: { height: 1, backgroundColor: '#E9DCE1' }, submit: { minHeight: 46, borderRadius: 9, backgroundColor: '#E41428', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 }, submitText: { color: 'white', fontSize: 14, fontWeight: '700' }, disabled: { opacity: 0.45 },
});
