import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowDownLeft, ChevronRight } from 'lucide-react-native';
import { walletStatusLabels, type WalletEntry } from '../../features/wallet';
import { colors, dateTime, money } from '../../theme';

export function WalletReceipt({ entry, onPress }: { entry: WalletEntry; onPress: () => void }) {
  const compact = useWindowDimensions().width < 760;
  const facts = [
    ['Tiền hàng', money(entry.grossAmount)], ['Phí sàn', money(entry.feeAmount)],
    ['Giao thành công', entry.deliveredAt ? dateTime(entry.deliveredAt) : 'Chờ xác minh'],
    ['Hết thời gian chờ', entry.hasActiveReturn ? 'Đang giữ do trả hàng / khiếu nại' : entry.availableAt ? dateTime(entry.availableAt) : 'Chưa xác định'],
  ];
  return <Pressable accessibilityRole="button" accessibilityLabel={`Xem đơn ${entry.orderCode}`} onPress={onPress} style={({ pressed }) => [s.row, compact && s.compact, pressed && s.pressed]}>
    <View style={[s.identity, compact && s.full]}><View style={s.icon}><ArrowDownLeft size={19} color={colors.primaryInk} /></View><View style={s.order}><Text style={s.code} numberOfLines={1}>{entry.orderCode}</Text><Text style={[s.status, entry.status === 'AVAILABLE' && { color: colors.green }]}>{walletStatusLabels[entry.status]}</Text></View>{compact && <ChevronRight size={15} color={colors.muted} />}</View>
    <View style={[s.facts, compact && s.mobileFacts]}>{facts.map(([label, value], index) => <View key={label} style={[s.fact, index > 1 && s.date, compact && s.mobileFact]}><Text style={s.caption}>{label}</Text><Text style={[s.value, index > 1 && s.dateValue]}>{value}</Text></View>)}</View>
    <Text style={[s.net, compact && s.mobileNet]}>{money(entry.netAmount)}</Text>
  </Pressable>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 17, borderBottomWidth: 1, borderBottomColor: colors.border },
  compact: { flexDirection: 'column', alignItems: 'stretch', gap: 12 }, pressed: { backgroundColor: colors.primarySoft },
  identity: { flex: 1.35, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }, full: { flex: 0, flexBasis: 'auto', flexShrink: 0, width: '100%' },
  order: { flex: 1, minWidth: 0, gap: 4 }, code: { color: colors.text, fontSize: 12, fontWeight: '700' }, status: { fontSize: 10, lineHeight: 15, color: colors.muted },
  icon: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  facts: { flex: 2.5, flexDirection: 'row', gap: 12 }, fact: { flex: 0.7, gap: 4, minWidth: 0 }, date: { flex: 1.3 }, caption: { fontSize: 10, lineHeight: 15, color: colors.muted },
  value: { fontSize: 12, lineHeight: 17, color: colors.text, fontWeight: '600', fontVariant: ['tabular-nums'] }, dateValue: { fontSize: 10, fontWeight: '400' },
  net: { minWidth: 90, fontSize: 14, fontWeight: '700', textAlign: 'right', color: colors.primaryInk, fontVariant: ['tabular-nums'] },
  mobileFacts: { flex: 0, flexBasis: 'auto', flexShrink: 0, flexWrap: 'wrap', gap: 12, paddingLeft: 42 }, mobileFact: { flex: 0, flexGrow: 1, flexBasis: '40%' }, mobileNet: { paddingLeft: 42, textAlign: 'left' },
});
