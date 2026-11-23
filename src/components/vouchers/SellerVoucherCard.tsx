import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { TicketPercent } from 'lucide-react-native';
import { money, ui } from '../../theme';
import { voucherStatusLabels, type SellerVoucher } from '../../features/vouchers';

export function SellerVoucherCard({ voucher: v, onDetails, onEdit, onDuplicate, onDisable }: { voucher: SellerVoucher; onDetails?: () => void; onEdit?: () => void; onDuplicate?: () => void; onDisable?: () => void }) {
  const date = (value: string) => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'Chưa chọn thời gian';
  return <View style={{ flex: 1, minWidth: 0, backgroundColor: '#FFF4F4', borderWidth: 1, borderColor: '#F5D9DC', borderRadius: 10, padding: 12, gap: 10, overflow: 'hidden' }}>
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 24, bottom: 20, borderLeftWidth: 3, borderColor: '#DF403B', borderStyle: 'dashed' }} />
    <View style={ui.between}><Text style={{ color: '#B5232C', fontSize: 11, fontWeight: '700', flex: 1 }}>{v.code}</Text><Text style={{ color: '#B5232C', fontSize: 10, backgroundColor: '#FFE0E1', borderRadius: 4, padding: 4 }}>{voucherStatusLabels[v.status]}</Text></View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Chi tiết ${v.name}`} disabled={!onDetails} onPress={onDetails} style={{ flexDirection: 'row', gap: 9, alignItems: 'center', minHeight: 44 }}>
      <TicketPercent size={28} color="#DF403B" strokeWidth={1.8} />
      <View style={{ flex: 1, gap: 4 }}><Text style={{ color: '#C8202A', fontSize: 14, lineHeight: 20, fontWeight: '800' }}>{v.name || 'Tên chương trình'}</Text>
        <Text style={{ color: '#C8202A', fontSize: 13, fontWeight: '700' }}>Giảm {v.discountType === 'PERCENT' ? `${v.discountValue}%` : money(v.discountValue)}</Text>
        <Text style={{ color: '#555964', fontSize: 11 }}>Đơn từ {money(v.minOrderAmount)}{v.maxDiscount != null ? ` · Tối đa ${money(v.maxDiscount)}` : ''}</Text>
      </View>
    </Pressable>
    <Text style={{ color: '#555964', fontSize: 11, lineHeight: 18 }}>{v.productIds.length ? `${v.productIds.length} sản phẩm được chọn` : 'Toàn bộ sản phẩm của shop'} · {v.usedCount}/{v.usageLimit ?? '∞'} lượt dùng</Text>
    <Text style={{ color: '#555964', fontSize: 11, lineHeight: 18 }}>{date(v.startsAt)} → {date(v.expiresAt)}</Text>
    {onDetails && <Pressable accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${v.code}`} onPress={onDetails} style={{ minHeight: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DF403B', borderRadius: 6 }}><Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>Xem chi tiết</Text></Pressable>}
    {(onEdit || onDuplicate || onDisable) && <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{[{ label: 'Chỉnh sửa', action: onEdit }, { label: 'Sao chép', action: onDuplicate }, { label: 'Kết thúc sớm', action: onDisable }].map(({ label, action }) => action && <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${label} ${v.code}`} onPress={action} style={{ minHeight: 36, paddingHorizontal: 8, justifyContent: 'center' }}><Text style={{ fontSize: 12, color: '#A82932', fontWeight: '600' }}>{label}</Text></Pressable>)}</View>}
  </View>;
}
