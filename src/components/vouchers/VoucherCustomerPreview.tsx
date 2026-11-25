import { StyleSheet, Text, View } from 'react-native';
import { TicketPercent, Truck } from 'lucide-react-native';
import type { SellerVoucher } from '../../features/vouchers';
import { colors } from '../../theme';

export function VoucherCustomerPreview({ voucher, minHeight }: { voucher: SellerVoucher; minHeight?: number }) {
  const shipping = voucher.discountType === 'SHIPPING';
  const Icon = shipping ? Truck : TicketPercent;
  const amount = (value: number) => `${value.toLocaleString('vi-VN')}đ`;
  const title = `Giảm ${voucher.discountType === 'PERCENT' ? `${voucher.discountValue.toLocaleString('vi-VN')}%` : amount(voucher.discountValue)}${shipping ? ' phí giao hàng' : ''}`;
  return <View style={[s.card, minHeight !== undefined && { minHeight }]}>
    <View pointerEvents="none" style={s.edge} />
    <Text numberOfLines={1} style={s.shop}>{voucher.storeName || 'Voucher shop'}</Text>
    <View style={s.content}>
      <View style={s.icon}><Icon size={25} color={shipping ? colors.primary : colors.surface} fill={shipping ? 'none' : colors.primary} strokeWidth={1.6} /></View>
      <View style={s.terms}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.minimum}>{`Đơn từ ${amount(voucher.minOrderAmount)}${voucher.discountType === 'PERCENT' && voucher.maxDiscount != null ? ` · Tối đa ${amount(voucher.maxDiscount)}` : ''}`}</Text>
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { minHeight: 104, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 16, gap: 8, borderRadius: 10, borderWidth: 1, borderColor: '#F5D9DC', backgroundColor: '#FFF4F4', overflow: 'hidden' },
  edge: { position: 'absolute', left: 0, top: 22, bottom: 18, borderLeftWidth: 3, borderColor: colors.primary, borderStyle: 'dashed' },
  shop: { alignSelf: 'flex-end', maxWidth: '80%', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, color: '#B5232C', backgroundColor: '#FFE0E1', fontSize: 10, lineHeight: 14, fontWeight: '700' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 2, minHeight: 44 },
  icon: { width: 32, height: 32, borderRadius: 6, backgroundColor: '#FFE7E7', alignItems: 'center', justifyContent: 'center' },
  terms: { flex: 1, minWidth: 0, gap: 3 },
  title: { color: '#C8202A', fontSize: 16, lineHeight: 23, fontWeight: '800' },
  minimum: { color: '#555964', fontSize: 12, lineHeight: 18 },
});
