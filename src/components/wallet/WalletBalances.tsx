import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Clock3, Info, Wallet } from 'lucide-react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { ShopWallet } from '../../features/wallet';
import { colors, money } from '../../theme';

function BalanceArtwork({ pending = false }: { pending?: boolean }) {
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={s.art}>
    <Svg width="142" height="122" viewBox="0 0 160 140">
      <Defs><LinearGradient id="wallet-face" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FF827B" /><Stop offset="1" stopColor="#C50F32" /></LinearGradient><LinearGradient id="coin" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFEBA4" /><Stop offset="1" stopColor="#FFAE30" /></LinearGradient></Defs>
      {pending ? <>
        <Ellipse cx="87" cy="125" rx="49" ry="7" fill="#E9B45A" opacity="0.12" />
        <Rect x="37" y="29" width="91" height="94" rx="15" fill="#FFDCAD" transform="rotate(10 83 75)" />
        <Path d="M49 32 L120 44 Q132 46 130 60 L128 69 L39 53 L41 43 Q42 31 49 32" fill="#FFC789" />
        <Path d="M64 24 L61 42 M109 32 L106 50" stroke="#FFB96E" strokeWidth="9" strokeLinecap="round" />
        {[0, 1].map(row => [0, 1, 2].map(col => <Rect key={`${row}-${col}`} x={53 + col * 22} y={67 + row * 23} width="14" height="10" rx="3" fill="#FFBA73" transform="rotate(10 83 75)" />))}
      </> : <>
        <Ellipse cx="82" cy="127" rx="57" ry="8" fill="#8D0924" opacity="0.22" />
        <Path d="M37 48 L112 40 Q122 39 123 50 L132 112 L29 115 Z" fill="#B71B31" />
        <Rect x="39" y="45" width="74" height="8" rx="4" fill="#FFDE85" />
        <Circle cx="104" cy="38" r="20" fill="url(#coin)" /><Circle cx="104" cy="38" r="15" fill="none" stroke="#FFEAAD" strokeWidth="2" />
        <Path d="M109 30 C98 25 94 36 104 38 C114 40 105 50 98 45 M107 26 L100 50" stroke="#ECA52F" fill="none" strokeWidth="3" />
        <Path d="M31 57 Q32 50 41 51 L124 56 Q134 57 133 69 L127 118 Q126 125 115 124 L30 117 Q22 116 24 105 Z" fill="url(#wallet-face)" />
        <Path d="M31 58 L123 64" stroke="#FFA29A" strokeWidth="2" opacity="0.7" />
        <Rect x="106" y="82" width="31" height="24" rx="7" fill="#B51B36" /><Circle cx="117" cy="94" r="4" fill="#FFD779" />
      </>}
    </Svg>
  </View>;
}

export function WalletBalances({ summary, onWithdraw }: { summary?: ShopWallet['summary']; onWithdraw: () => void }) {
  return <View style={s.row}>
    <View style={[s.panel, s.available]}>
      <View style={s.title}><Wallet size={18} color="white" /><Text style={s.whiteLabel}>Số dư khả dụng</Text><Info size={13} color="#FFE1E0" /></View>
      <Text style={[s.amount, s.white]}>{summary ? money(summary.availableBalance) : '—'}</Text>
      <Pressable accessibilityRole="button" onPress={onWithdraw} style={({ pressed }) => [s.withdraw, { opacity: pressed ? 0.8 : 1 }]}><ArrowRight size={15} color={colors.primaryInk} /><Text style={s.withdrawText}>Rút tiền</Text></Pressable>
      <BalanceArtwork />
    </View>
    <View style={[s.panel, s.pending]}>
      <View style={s.title}><Clock3 size={18} color={colors.amber} /><Text style={s.label}>Tiền chờ quyết toán</Text><Info size={13} color={colors.muted} /></View>
      <Text style={[s.amount, s.pendingAmount]}>{summary ? money(summary.pendingBalance) : '—'}</Text>
      <Text style={s.caption}>Từ các đơn đang trong thời gian bảo vệ 7 ngày.</Text>
      <BalanceArtwork pending />
    </View>
  </View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  panel: { flexGrow: 1, flexBasis: 280, minWidth: 0, padding: 20, minHeight: 164, borderRadius: 12, borderWidth: 1, overflow: 'hidden', justifyContent: 'center', gap: 8 },
  available: { backgroundColor: '#DC2935', borderColor: '#E7474E' },
  pending: { backgroundColor: '#FFF8EC', borderColor: '#F2E7D4' },
  title: { flexDirection: 'row', alignItems: 'center', gap: 7, zIndex: 1 },
  label: { color: colors.text, fontSize: 12, fontWeight: '600' },
  whiteLabel: { color: '#FFF8F8', fontSize: 12, fontWeight: '500' },
  amount: { fontSize: 32, lineHeight: 42, fontWeight: '800', letterSpacing: -0.8, zIndex: 1, fontVariant: ['tabular-nums'] },
  white: { color: 'white' }, pendingAmount: { color: colors.amber },
  caption: { fontSize: 11, lineHeight: 17, color: colors.muted, maxWidth: '68%', zIndex: 1 },
  withdraw: { alignSelf: 'flex-start', minHeight: 36, borderRadius: 6, paddingHorizontal: 13, backgroundColor: 'white', flexDirection: 'row', alignItems: 'center', gap: 6, zIndex: 1 },
  withdrawText: { color: colors.primaryInk, fontWeight: '700', fontSize: 12 },
  art: { position: 'absolute', right: 4, bottom: 3, opacity: 0.95 },
});
