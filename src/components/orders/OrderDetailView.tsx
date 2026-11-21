import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Card, ProductPicture, StatusBadge } from '../ui';
import { merchandiseTotal } from '../../features/model';
import { historyLabels, methodLabels, paymentLabels, shippingLabels } from '../../features/order-detail';
import type { OrderDetail } from '../../features/order-detail';
import { colors, dateTime, money, sectionHeading, ui } from '../../theme';

function Field({ label, value, strong = false }: { label: string; value?: string | null; strong?: boolean }) {
  return <View style={styles.field}><Text style={styles.fieldLabel}>{label}</Text><Text selectable style={[styles.fieldValue, strong && styles.emphasis]}>{value || 'Chưa có thông tin'}</Text></View>;
}
const timestamp = (value?: string | null) => value ? dateTime(value) : null;

export function OrderDetailView({ order }: { order: OrderDetail }) {
  const wide = useWindowDimensions().width >= 1024;
  return <>
    <Card style={styles.card}>
      <View style={styles.summary}><StatusBadge compact status={order.status} /><Text style={styles.label}>{paymentLabels[order.paymentStatus] ?? order.paymentStatus}</Text></View>
      <Field label="Mã đơn hàng" value={`#${order.code ?? order.id}`} />
      <Field label="Ngày đặt hàng" value={dateTime(order.createdAt)} />
      {order.confirmedAt && <Field label="Ngày xác nhận" value={timestamp(order.confirmedAt)} />}
      {order.completedAt && <Field label="Ngày hoàn thành" value={timestamp(order.completedAt)} />}
      {order.cancelledAt && <Field label="Ngày hủy đơn" value={timestamp(order.cancelledAt)} />}
    </Card>
    <View style={[styles.layout, wide && styles.wide]}>
      <View style={[styles.main, wide && { flex: 1 }]}>
        <Card style={styles.card}><Text {...sectionHeading} style={styles.title}>Ghi chú của khách hàng</Text><Text selectable style={styles.body}>{order.note.trim() ? order.note : 'Khách hàng không để lại ghi chú.'}</Text></Card>
        <Card style={styles.card}><Text {...sectionHeading} style={styles.title}>Sản phẩm ({order.items.reduce((sum, item) => sum + item.quantity, 0)})</Text>
          {order.items.map(item => <View key={item.id} style={styles.line}>
            <View style={styles.product}><ProductPicture art="gift" imageUrl={item.imageUrl} size={52} fit="contain" /><View style={styles.productInfo}><Text selectable style={styles.label}>{item.name}</Text><Text selectable style={styles.small}>SKU: {item.sku || 'Chưa có thông tin'}</Text><Text style={styles.small}>Phân loại: {item.variantName || 'Chưa có thông tin'}</Text></View></View>
            <Field label="Đơn giá × số lượng" value={`${money(item.price)} × ${item.quantity}`} />
            {item.discount > 0 && <Field label="Giảm giá sản phẩm" value={`−${money(item.discount)}`} />}
            <Field label="Thành tiền" value={money(item.total ?? item.price * item.quantity)} strong />
          </View>)}
        </Card>
        <Card style={styles.card}><Text {...sectionHeading} style={styles.title}>Lịch sử xử lý đơn hàng</Text>
          {order.history.length ? order.history.map((event, index) => <View key={`${event.createdAt}/${index}`} style={styles.line}>
            <Text style={styles.label}>{historyLabels[event.newStatus] ?? event.newStatus}</Text><Text style={styles.small}>{dateTime(event.createdAt)}</Text>
            {!!event.oldStatus && <Text style={styles.small}>{historyLabels[event.oldStatus] ?? event.oldStatus} → {historyLabels[event.newStatus] ?? event.newStatus}</Text>}
            {!!event.note && <Text selectable style={styles.body}>{event.note}</Text>}
          </View>) : <Text style={styles.small}>Chưa có lịch sử xử lý.</Text>}
        </Card>
      </View>
      <View style={[styles.side, wide && styles.sideWide]}>
        <Card style={styles.card}><Text {...sectionHeading} style={styles.title}>Thông tin nhận hàng</Text>
          <Field label="Người nhận" value={order.customer} /><Field label="Số điện thoại" value={order.phone} />
          <Text style={styles.small}>Địa chỉ giao hàng</Text><Text selectable style={styles.body}>{order.address || 'Chưa có thông tin'}</Text>
        </Card>
        <Card style={styles.card}><Text {...sectionHeading} style={styles.title}>Thanh toán</Text>
          <Field label="Phương thức" value={order.paymentMethod ? methodLabels[order.paymentMethod] ?? order.paymentMethod : null} />
          <Field label="Trạng thái" value={paymentLabels[order.paymentStatus] ?? order.paymentStatus} />
          {order.paidAt && <Field label="Ngày thanh toán" value={timestamp(order.paidAt)} />}
          <View style={ui.divider} />
          <Field label="Tổng tiền hàng" value={money(order.subtotal ?? merchandiseTotal(order))} />
          <Field label="Giảm giá tiền hàng" value={`−${money(order.discount ?? 0)}`} />
          <Field label="Phí giao hàng" value={money(order.shipping)} />
          <Field label="Giảm phí giao hàng" value={`−${money(order.shippingDiscount ?? 0)}`} />
          <View style={ui.divider} /><Field label="Tổng thanh toán" value={money(order.total!)} strong />
          {order.vouchers.length > 0 && <><View style={ui.divider} /><Text style={styles.label}>Mã giảm giá đã áp dụng</Text>{order.vouchers.map((voucher, index) => <View key={`${voucher.code}/${index}`} style={styles.voucher}><Text selectable style={styles.label}>{voucher.code}</Text><Text style={styles.small}>{voucher.name}</Text><Text style={styles.small}>{voucher.discountType === 'SHIPPING' ? 'Giảm phí giao hàng' : 'Giảm giá'}: {money(voucher.discount)}</Text></View>)}</>}
        </Card>
        <Card style={styles.card}><Text {...sectionHeading} style={styles.title}>Vận chuyển</Text>
          {order.shipments.length ? order.shipments.map(shipment => <View key={shipment.id} style={styles.line}>
            <Field label="Đơn vị vận chuyển" value={shipment.carrier} /><Field label="Mã vận đơn" value={shipment.trackingCode} />
            <Field label="Trạng thái vận chuyển" value={shippingLabels[shipment.status] ?? shipment.status} />
            <Field label="Ngày bàn giao" value={timestamp(shipment.shippedAt)} /><Field label="Ngày giao thành công" value={timestamp(shipment.deliveredAt)} />
          </View>) : <Text style={styles.small}>Chưa có vận đơn.</Text>}
        </Card>
      </View>
    </View>
  </>;
}

const styles = StyleSheet.create({
  card: { padding: 12, gap: 8, borderRadius: 8 },
  title: { ...ui.title, fontSize: 15, lineHeight: 21 },
  body: { ...ui.body, fontSize: 12, lineHeight: 18 },
  label: { ...ui.label, fontSize: 12, lineHeight: 18 },
  small: { ...ui.small, fontSize: 10, lineHeight: 16 },
  layout: { gap: 12 }, wide: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { minWidth: 0, gap: 12 }, side: { gap: 12, minWidth: 0 }, sideWide: { width: 320 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  field: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  fieldLabel: { ...ui.small, fontSize: 10, lineHeight: 16, flexShrink: 1 }, fieldValue: { ...ui.body, fontSize: 12, lineHeight: 18, textAlign: 'right', flexShrink: 1 },
  emphasis: { color: colors.primaryInk, fontWeight: '700' },
  product: { flexDirection: 'row', alignItems: 'center', gap: 10 }, productInfo: { flex: 1, minWidth: 0, gap: 4 },
  line: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, gap: 6 },
  voucher: { gap: 4 },
});
