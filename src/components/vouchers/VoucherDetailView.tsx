import { useState, type ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { ArrowRight, Ban, CalendarDays, Check, CirclePercent, ClipboardCopy, Copy, FileText, History, Inbox, Pencil, TicketPercent, Users, Wallet, type LucideIcon } from 'lucide-react-native';
import { Button } from '../ui';
import { voucherActionLabel, voucherStatusLabels, type SellerVoucher, type VoucherDetail, type VoucherDescriptionProduct } from '../../features/vouchers';
import { colors, sectionHeading, ui } from '../../theme';
import { VoucherCustomerPreview } from './VoucherCustomerPreview';
import { detailStyles as s } from './voucher-detail.styles';

const amount = (value: number) => `${value.toLocaleString('vi-VN')}đ`;
const benefit = (voucher: SellerVoucher) => `Giảm ${voucher.discountType === 'PERCENT' ? `${voucher.discountValue.toLocaleString('vi-VN')}%` : amount(voucher.discountValue)}${voucher.discountType === 'SHIPPING' ? ' phí giao hàng' : ''}`;
const date = (value: string, seconds = true) => {
  const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' as const } : {}), hour12: false, timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
  const day = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
  return `${time} · ${day}`;
};

function Status({ voucher }: { voucher: SellerVoucher }) {
  const [ink, background] = voucher.status === 'ACTIVE' ? [colors.green, '#E7F6E5'] : voucher.status === 'UPCOMING' ? [colors.amber, colors.amberSoft] : voucher.status === 'DISABLED' ? [colors.primaryInk, colors.primarySoft] : [colors.muted, '#F0F0F4'];
  return <View style={[s.badge, { backgroundColor: background }]}><View style={[s.dot, { backgroundColor: ink }]} /><Text style={[s.badgeText, { color: ink }]}>{voucherStatusLabels[voucher.status]}</Text></View>;
}
function Panel({ title, Icon, children, onLayout }: { title: string; Icon: LucideIcon; children: ReactNode; onLayout?: (event: LayoutChangeEvent) => void }) {
  return <View style={s.panel} onLayout={onLayout}><View style={s.panelHead}><Icon size={19} color={colors.primaryInk} strokeWidth={1.8} /><Text {...sectionHeading} style={s.panelTitle}>{title}</Text></View>{children}</View>;
}
function Info({ label, children }: { label: string; children: ReactNode }) {
  return <View style={s.infoRow}><Text style={s.infoLabel}>{label}</Text><View style={s.infoValue}>{typeof children === 'string' ? <Text selectable style={s.valueText}>{children}</Text> : children}</View></View>;
}
function CodeCopy({ onCopy, copied }: { onCopy?: () => void; copied: boolean }) {
  if (!onCopy) return null;
  const Icon = copied ? Check : Copy;
  return <Pressable accessibilityRole="button" accessibilityLabel="Sao chép mã voucher" hitSlop={6} onPress={onCopy} style={({ pressed }) => [s.copy, { opacity: pressed ? 0.6 : 1 }]}><Icon size={14} color={colors.text} /></Pressable>;
}

export function VoucherDetailActions({ voucher, onDuplicate, onEdit, onDisable }: { voucher: SellerVoucher; onDuplicate: () => void; onEdit: () => void; onDisable: () => void }) {
  const { width } = useWindowDimensions();
  const touch = Platform.OS !== 'web';
  const actions = [
    ...(voucher.canEdit ? [{ label: 'Chỉnh sửa voucher', Icon: Pencil, onPress: onEdit, danger: false }] : []),
    { label: 'Sao chép voucher', Icon: ClipboardCopy, onPress: onDuplicate, danger: false },
    ...(voucher.status === 'ACTIVE' || voucher.status === 'UPCOMING' ? [{ label: 'Kết thúc sớm', Icon: Ban, onPress: onDisable, danger: true }] : []),
  ];
  return <View style={[s.actions, width < 980 && { width: Math.max(0, width - 32), maxWidth: '100%' }]}>{actions.map(({ label, Icon, onPress, danger }) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.action, touch && { minHeight: 44 }, danger && { backgroundColor: '#D51E28', borderColor: '#D51E28' }, pressed && { opacity: 0.75 }]}><Icon size={15} color={danger ? colors.surface : colors.primaryInk} /><Text style={[s.actionText, danger && { color: colors.surface }]}>{label}</Text></Pressable>)}</View>;
}

export function VoucherDetailView({ detail, products, page, onPageChange, onCopy, copied, copyError }: {
  detail: VoucherDetail; products: readonly VoucherDescriptionProduct[]; page: number; onPageChange: (page: number) => void;
  onCopy?: () => void; copied: boolean; copyError: string;
}) {
  const { width } = useWindowDimensions(), voucher = detail.voucher;
  const [validityHeight, setValidityHeight] = useState<number>();
  const wide = width >= 980;
  const rate = voucher.usageLimit && voucher.usageLimit > 0 ? `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(voucher.usedCount / voucher.usageLimit * 100)}%` : '—';
  const productNames = new Map(products.map(product => [product.id, product.name]));
  const metrics = [
    { label: 'Đã nhận', value: voucher.claimedCount.toLocaleString('vi-VN'), Icon: Users },
    { label: 'Đã sử dụng', value: voucher.usedCount.toLocaleString('vi-VN'), Icon: TicketPercent },
    { label: 'Lượt dùng tối đa', value: voucher.usageLimit?.toLocaleString('vi-VN') ?? 'Không giới hạn', Icon: Wallet },
    { label: 'Tỷ lệ sử dụng', value: rate, Icon: CirclePercent },
  ];
  return <View style={[s.columns, { flexDirection: wide ? 'row' : 'column' }]}>
    <View style={[s.column, wide ? { flex: 1.24 } : { width: '100%' }]}>
      <VoucherCustomerPreview voucher={voucher} minHeight={validityHeight} />
      {copied && <Text accessibilityLiveRegion="polite" style={[ui.small, { color: colors.green }]}>Đã sao chép mã voucher.</Text>}
      {!!copyError && <Text accessibilityRole="alert" style={ui.error}>{copyError}</Text>}
      <View style={s.stats}>{metrics.map(({ label, value, Icon }) => <View key={label} style={[s.metric, { flexBasis: width >= 700 ? '22%' : '45%' }]}><View style={s.metricIcon}><Icon size={21} color={colors.primaryInk} strokeWidth={1.7} /></View><View style={{ flex: 1, minWidth: 0 }}><Text style={[s.metricValue, value.length > 9 && { fontSize: 12, lineHeight: 17 }]}>{value}</Text><Text style={s.metricLabel}>{label}</Text></View></View>)}</View>
      <Panel title="Thông tin voucher" Icon={FileText}>
        <Info label="Mã voucher"><View style={s.codeRow}><Text selectable style={[s.valueText, { flexShrink: 1 }]}>{voucher.code}</Text><CodeCopy onCopy={onCopy} copied={copied} /></View></Info>
        <Info label="Ưu đãi">{benefit(voucher)}</Info>
        {voucher.discountType === 'PERCENT' && voucher.maxDiscount != null && <Info label="Giảm tối đa">{amount(voucher.maxDiscount)}</Info>}
        <Info label="Điều kiện áp dụng">{`Đơn từ ${amount(voucher.minOrderAmount)}`}</Info>
        <Info label="Phạm vi áp dụng">{voucher.productIds.length ? <><Text style={s.valueText}>Một số sản phẩm của shop</Text>{voucher.productIds.map((id, index) => <Text key={id} style={[s.valueText, { color: colors.muted }]}>{`- ${productNames.get(id) ?? `Sản phẩm được chọn ${index + 1}`}`}</Text>)}</> : 'Toàn bộ sản phẩm của shop'}</Info>
        <Info label="Giới hạn sử dụng">{`Mỗi người tối đa ${voucher.perUserLimit} lượt`}</Info>
        <Info label="Trạng thái"><Status voucher={voucher} /></Info>
        {!!voucher.description && <View style={s.description}><Text style={s.infoLabel}>Mô tả</Text><Text style={s.valueText}>{voucher.description}</Text></View>}
        {!!voucher.disabledReason && <View style={s.description}><Text style={[s.valueText, { color: colors.primaryInk }]}>Lý do kết thúc: {voucher.disabledReason}</Text></View>}
      </Panel>
    </View>
    <View style={[s.column, wide ? { flex: 1 } : { width: '100%' }]}>
      <Panel title="Thời gian hiệu lực" Icon={CalendarDays} onLayout={event => setValidityHeight(event.nativeEvent.layout.height)}>
        <View style={s.dates}>
          {[{ label: 'Bắt đầu', value: voucher.startsAt, ink: colors.green, soft: colors.greenSoft }, { label: 'Kết thúc', value: voucher.expiresAt, ink: colors.primaryInk, soft: colors.primarySoft }].map((item, index) => <View key={item.label} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {index === 1 && <ArrowRight size={15} color={colors.muted} />}
            <View style={s.dateBlock}><View style={[s.dateIcon, { backgroundColor: item.soft }]}><CalendarDays size={20} color={item.ink} strokeWidth={1.7} /></View><View style={{ flex: 1, minWidth: 0 }}><Text style={s.dateLabel}>{item.label}</Text><Text style={s.dateValue}>{date(item.value)}</Text></View></View>
          </View>)}
        </View>
      </Panel>
      <Panel title="Lịch sử quản lý" Icon={History}>
        <View style={s.timeline}>{detail.actions.length ? detail.actions.map((action, index) => <View key={`${action.createdAt}/${index}`} style={s.timelineRow}>
          <View style={s.track}>{index < detail.actions.length - 1 && <View style={s.timelineLine} />}<View style={s.timelineDot} /></View>
          <View style={s.timelineBody}><View style={s.timelineTop}><Text style={s.timelineDate}>{date(action.createdAt, false)}</Text><Text style={s.timelineAction}>{voucherActionLabel(action.action)}</Text></View>{!!action.reason && <Text style={s.timelineDate}>{action.reason}</Text>}</View>
        </View>) : <Text style={[ui.small, { paddingVertical: 10 }]}>Chưa có thao tác quản lý.</Text>}</View>
      </Panel>
      <Panel title="Lịch sử sử dụng" Icon={TicketPercent}>
        {!detail.usages.items.length ? <View style={s.empty}><View style={s.emptyIcon}><Inbox size={42} strokeWidth={1.3} color="#818697" /><View style={{ position: 'absolute', right: 3, top: -2, width: 3, height: 8, borderRadius: 2, backgroundColor: colors.primary, transform: [{ rotate: '20deg' }] }} /></View><Text style={s.emptyTitle}>Chưa có lượt sử dụng</Text><Text style={s.emptyCaption}>Voucher này chưa được khách hàng sử dụng.</Text></View> : detail.usages.items.map(use => <View key={use.id} style={s.usage}><View style={ui.between}><Text style={[s.valueText, { fontWeight: '700', color: colors.primaryInk }]}>Giảm {amount(use.discountAmount)}</Text><Text style={s.timelineDate}>{use.status === 'APPLIED' ? 'Đã giữ / sử dụng' : 'Đã hoàn lượt'}</Text></View><Text style={s.timelineDate}>{date(use.createdAt)}</Text><Text selectable style={s.valueText}>Đơn hàng: {use.orderId}</Text></View>)}
        {detail.usages.totalPages > 1 && <View style={s.pagination}><Button compact secondary title="Trước" disabled={page === 1} onPress={() => onPageChange(page - 1)} /><Text style={s.timelineDate}>{page}/{detail.usages.totalPages}</Text><Button compact secondary title="Sau" disabled={page >= detail.usages.totalPages} onPress={() => onPageChange(page + 1)} /></View>}
      </Panel>
    </View>
  </View>;
}
