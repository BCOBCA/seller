import React, { useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDown, ArrowRight, ArrowUp, BarChart3, MessageSquare, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, ClipboardList, Clock3, Info, Package, Plus, RotateCw, ShoppingCart, Tag, Truck, Undo2, X } from 'lucide-react-native';
import { useSeller } from '../features/store';
import { dashboardData } from '../features/dashboard';
import { RevenueArtwork } from '../components/dashboard/RevenueArtwork';
import { RevenueChart } from '../components/dashboard/RevenueChart';
import { RecentOrders } from '../components/dashboard/RecentOrders';
import { colors, money, sectionHeading } from '../theme';

export default function DashboardScreen() {
  const { summary, orders, products, reload } = useSeller();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [period, setPeriod] = useState<7 | 30>(7);
  const [pickerOpen, setPickerOpen] = useState(false);
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const chartY = useRef(0);
  const data = useMemo(() => dashboardData(orders, period), [orders, period]);
  const twoColumns = width >= 760;
  const tiny = width < 760;
  const changeLabel = data.change === null ? `Phát sinh doanh thu trong ${period} ngày qua` : `${Math.abs(data.change).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% so với ${period} ngày trước`;
  const metrics = [
    { title: 'Tổng đơn hàng', value: data.total, Icon: ShoppingCart, tone: '#E92E40', background: '#FFE9ED', status: 'all' },
    { title: 'Đang giao', value: data.shipping, Icon: Truck, tone: '#2477E8', background: '#E8F1FF', status: 'shipping' },
    { title: 'Đã hoàn thành', value: data.completed, Icon: CheckCircle2, tone: '#289951', background: '#E4F6EA', status: 'completed' },
    { title: 'Đơn hủy / Trả hàng', value: data.returned, Icon: Undo2, tone: '#D56C20', background: '#FFF0E3', status: 'returned' },
  ];
  const tasks = [
    { title: 'Đơn chờ xác nhận', detail: 'Tiếp nhận và xử lý đơn mới', count: summary.pending, Icon: Clock3, onPress: () => router.navigate('/orders?status=pending') },
    { title: 'Đơn chờ giao hàng', detail: 'Sẵn sàng bàn giao vận chuyển', count: summary.ready, Icon: Truck, onPress: () => router.navigate('/orders?status=ready_to_ship') },
    { title: 'Sản phẩm sắp hết', detail: 'Tồn kho dưới hoặc bằng 5 sản phẩm', count: summary.lowStock, Icon: Package, onPress: () => router.navigate('/products?low=1') },
  ];
  const shortcuts = [
    { title: 'Thêm sản phẩm', Icon: Plus, tone: '#E84353', background: '#FFE7EB', onPress: () => router.push('/product/new') },
    { title: 'Quản lý sản phẩm', Icon: ShoppingCart, tone: '#257EE9', background: '#E8F3FF', onPress: () => router.navigate('/products') },
    { title: 'Quản lý đơn hàng', Icon: ClipboardList, tone: '#9152D9', background: '#F2EAFD', onPress: () => router.navigate('/orders') },
    { title: 'Xem đánh giá', Icon: MessageSquare, tone: '#D77722', background: '#FFF1E2', onPress: () => router.push('/reviews') },
    { title: 'Tạo khuyến mãi', Icon: Tag, tone: '#35995D', background: '#E5F6E9', disabled: false, onPress: () => router.push('/vouchers') },
    { title: 'Xem báo cáo', Icon: BarChart3, tone: '#367ED0', background: '#EAF3FF', onPress: undefined },
  ];
  const periodButton = (hero = false) => <Pressable accessibilityRole="button" accessibilityLabel={`Khoảng thời gian: ${period} ngày gần đây. Chọn khoảng thời gian`} accessibilityState={{ expanded: pickerOpen }} onPress={() => setPickerOpen(true)} style={({ pressed }) => [styles.period, hero && styles.heroPeriod, pressed && styles.pressed]}><CalendarDays size={13} color={hero ? '#FFFFFF' : colors.muted} /><Text style={[styles.periodText, hero && styles.heroText]}>{period} ngày gần đây</Text><ChevronDown size={13} color={hero ? '#FFFFFF' : colors.muted} /></Pressable>;
  return <>
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} style={styles.page} contentContainerStyle={[styles.content, width < 600 && styles.mobileContent]}>
      <View style={styles.hero}>
        <View pointerEvents="none" style={styles.heroShape} />
        <View pointerEvents="none" style={[styles.artwork, width < 600 && styles.mobileArtwork]}><RevenueArtwork /></View>
        <View style={styles.heroContent}>
          <View style={styles.heroHeading}><Text accessibilityRole="header" style={styles.heroTitle}>Tổng quan kinh doanh</Text>{periodButton(true)}</View>
          <View style={styles.revenueLabel}><Text style={styles.heroCaption}>Doanh thu đơn hoàn thành</Text><Info size={13} color="#FFE3E4" /></View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={[styles.amount, { maxWidth: width < 600 ? '100%' : '65%' }]}>{money(data.revenue)}</Text>
          <View style={styles.comparison}>{data.change !== null && (data.change < 0 ? <ArrowDown size={13} color="#FFFFFF" /> : <ArrowUp size={13} color="#D3FFAF" />)}<Text style={[styles.comparisonText, data.change !== null && data.change < 0 && styles.heroText]}>{changeLabel}</Text></View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Tải lại dữ liệu tổng quan" onPress={() => void reload()} style={({ pressed }) => [styles.refresh, pressed && styles.pressed]}><RotateCw size={17} color="#FFFFFF" /></Pressable>
      </View>
      <View style={styles.metrics}>{metrics.map(({ title, value, Icon, tone, background, status }) => <Pressable key={title} accessibilityRole="button" accessibilityLabel={`${title}: ${value}. Xem đơn hàng`} onPress={() => router.navigate(`/orders?status=${status}`)} style={({ pressed }) => [styles.metric, tiny && styles.metricHalf, width < 700 && styles.metricNarrow, pressed && styles.pressed]}><View style={styles.metricHeader}><View style={[styles.metricIcon, { backgroundColor: background }]}><Icon size={22} color={tone} strokeWidth={1.8} /></View><Text style={styles.metricLabel}>{title}</Text></View><View style={styles.metricBody}><Text style={styles.metricNumber}>{String(value).padStart(2, '0')}</Text><Text style={styles.metricDetail}>{data.total ? Math.round(value / data.total * 100) : 0}% đơn trong kỳ</Text></View></Pressable>)}</View>
      <View onLayout={event => { chartY.current = event.nativeEvent.layout.y; }} style={[styles.middle, !twoColumns && styles.stacked]}>
        <View style={[styles.panel, styles.chartPanel]}><View style={styles.sectionHead}><Text {...sectionHeading} style={styles.sectionTitle}>Doanh thu theo thời gian</Text>{periodButton()}</View><RevenueChart days={data.days} /></View>
        <View style={[styles.panel, styles.tasksPanel]}><View style={styles.sectionHead}><Text {...sectionHeading} style={styles.sectionTitle}>Việc cần xử lý</Text><Text style={styles.taskBadge}>{summary.pending + summary.ready + summary.lowStock} việc</Text></View><View style={styles.taskList}>{tasks.map(({ title, detail, count, Icon, onPress }, index) => <Pressable key={title} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.task, index > 0 && styles.taskBorder, pressed && styles.pressed]}><View style={styles.taskIcon}><Icon size={21} color="#DF3845" strokeWidth={1.8} /></View><View style={styles.taskBody}><Text style={styles.taskTitle}>{title}</Text><Text style={styles.taskDetail}>{detail}</Text></View><Text style={styles.taskCount}>{count}</Text><ChevronRight size={16} color={colors.muted} /></Pressable>)}</View><Pressable accessibilityRole="button" onPress={() => router.navigate('/orders')} style={({ pressed }) => [styles.taskFooter, pressed && styles.pressed]}><Text style={styles.taskFooterText}>Quản lý tất cả đơn hàng</Text><ArrowRight size={14} color={colors.muted} /></Pressable></View>
      </View>
      <View style={styles.quickSection}><Text {...sectionHeading} style={styles.sectionTitle}>Quản lý nhanh</Text><View style={styles.shortcuts}>{shortcuts.map(({ title, Icon, tone, background, disabled, onPress }) => <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { if (title === 'Xem báo cáo') { setPeriod(30); scroll.current?.scrollTo({ y: chartY.current, animated: false }); } else onPress?.(); }} style={({ pressed }) => [styles.shortcut, { width: width >= 900 ? '15.6%' : '31.5%' }, pressed && styles.pressed]}><View style={[styles.shortcutIcon, { backgroundColor: background }]}><Icon size={23} color={tone} strokeWidth={1.8} /></View><Text style={styles.shortcutTitle}>{title}</Text>{disabled && <Text style={styles.comingSoon}>Sắp có</Text>}</Pressable>)}</View></View>
      <RecentOrders orders={orders} products={products} />
    </ScrollView>
    <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}><View style={styles.scrim}><Pressable accessibilityRole="button" accessibilityLabel="Đóng bộ lọc thời gian" onPress={() => setPickerOpen(false)} style={StyleSheet.absoluteFill} /><View accessibilityViewIsModal style={styles.picker}><View style={styles.sectionHead}><Text {...sectionHeading} style={styles.sectionTitle}>Khoảng thời gian</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={() => setPickerOpen(false)} style={styles.close}><X size={20} color={colors.muted} /></Pressable></View>{([7, 30] as const).map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: period === value }} onPress={() => { setPeriod(value); setPickerOpen(false); }} style={({ pressed }) => [styles.periodOption, period === value && styles.selectedPeriod, pressed && styles.pressed]}><Text style={styles.taskTitle}>{value} ngày gần đây</Text>{period === value && <Check size={20} color={colors.primaryInk} />}</Pressable>)}</View></View></Modal>
  </>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F5F5FA' }, content: { width: '100%', maxWidth: 1280, alignSelf: 'center', padding: 24, paddingBottom: 32, gap: 16 }, mobileContent: { padding: 12, gap: 12, paddingBottom: 24 },
  hero: { minHeight: 204, backgroundColor: '#DC2938', borderRadius: 14, overflow: 'hidden', justifyContent: 'center' },
  heroShape: { position: 'absolute', width: 550, height: 400, backgroundColor: '#EF3440', opacity: .65, transform: [{ rotate: '-30deg' }], left: '38%', top: -200 },
  artwork: { position: 'absolute', width: '48%', height: '100%', right: 24, bottom: -4 }, mobileArtwork: { width: '48%', right: -5, opacity: .7, bottom: -10 },
  heroContent: { gap: 10, paddingHorizontal: 26, paddingVertical: 24, alignItems: 'flex-start' }, heroHeading: { flexDirection: 'row', gap: 20, alignItems: 'center', flexWrap: 'wrap', paddingRight: 28 },
  heroTitle: { fontSize: 18, lineHeight: 24, color: '#FFFFFF', fontWeight: '700', letterSpacing: -.3 }, heroText: { color: '#FFFFFF' }, heroCaption: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },
  revenueLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }, amount: { fontSize: 40, lineHeight: 48, fontWeight: '800', letterSpacing: -1.3, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  comparison: { flexDirection: 'row', alignItems: 'center', gap: 5 }, comparisonText: { fontSize: 11, lineHeight: 17, fontWeight: '500', color: '#D3FFAF' },
  refresh: { position: 'absolute', right: 8, top: 8, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  period: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 6, backgroundColor: '#FCFCFF' }, heroPeriod: { backgroundColor: '#CE2533', borderColor: '#F5757C' }, periodText: { fontSize: 11, fontWeight: '500', color: '#606575' },
  metrics: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' }, metric: { flex: 1, alignItems: 'stretch', gap: 10, borderWidth: 1, borderColor: '#EBEBF2', backgroundColor: colors.surface, padding: 16, borderRadius: 12, minHeight: 108, boxShadow: '0 3px 10px rgba(36, 36, 63, 0.04)' }, metricHalf: { flexBasis: '46%' }, metricNarrow: { gap: 8, padding: 12 },
  metricHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 }, metricIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, metricBody: { gap: 3 }, metricLabel: { flex: 1, minWidth: 0, fontSize: 11, lineHeight: 16, fontWeight: '500', color: '#505362' }, metricNumber: { fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -.8, color: colors.text, fontVariant: ['tabular-nums'] }, metricDetail: { fontSize: 10, lineHeight: 15, color: colors.muted },
  middle: { flexDirection: 'row', gap: 16, alignItems: 'stretch' }, stacked: { flexDirection: 'column' }, panel: { padding: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E9EAF1', borderRadius: 12, boxShadow: '0 3px 14px rgba(35, 39, 65, 0.03)' }, chartPanel: { flex: 1.5, minWidth: 0 }, tasksPanel: { flex: 1, minWidth: 0 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }, sectionTitle: { color: colors.text, fontSize: 16, lineHeight: 23, fontWeight: '700', letterSpacing: -.3 }, taskBadge: { backgroundColor: '#FFE8EB', color: '#C62637', borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: '600' },
  taskList: { marginTop: 10 }, task: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 }, taskBorder: { borderTopWidth: 1, borderTopColor: '#F0F0F6' }, taskIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFECEF', alignItems: 'center', justifyContent: 'center' }, taskBody: { flex: 1, gap: 3 }, taskTitle: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.text }, taskDetail: { fontSize: 11, lineHeight: 16, color: colors.muted }, taskCount: { fontSize: 18, fontWeight: '700', color: '#D82B3C', fontVariant: ['tabular-nums'] },
  taskFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, marginBottom: -10 }, taskFooterText: { fontSize: 11, color: colors.muted },
  quickSection: { gap: 12 }, shortcuts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }, shortcut: { alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 112, paddingHorizontal: 8, paddingVertical: 16, backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: '#ECECF3', boxShadow: '0 3px 12px rgba(35, 39, 65, 0.025)' }, shortcutIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }, shortcutTitle: { fontSize: 12, lineHeight: 18, fontWeight: '500', color: colors.text, textAlign: 'center' }, comingSoon: { fontSize: 10, color: colors.muted, lineHeight: 12 },
  pressed: { opacity: .75 }, scrim: { flex: 1, backgroundColor: 'rgba(22, 25, 39, .38)', alignItems: 'center', justifyContent: 'center', padding: 24 }, picker: { backgroundColor: colors.surface, padding: 20, borderRadius: 16, width: '100%', maxWidth: 360, gap: 12 }, close: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }, periodOption: { minHeight: 52, paddingHorizontal: 16, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, selectedPeriod: { backgroundColor: colors.primarySoft },
});
