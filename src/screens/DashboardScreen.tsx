import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDown, ArrowRight, ArrowUp, BarChart3, MessageSquare, ChevronRight, ClipboardList, Clock3, Info, Package, Plus, ShoppingCart, Tag, Truck } from 'lucide-react-native';
import { useSeller } from '../features/store';
import { dashboardData, topSellingProducts } from '../features/dashboard';
import { dateRange, type Preset } from '../features/dashboard-range';
import { DateRangePicker } from '../components/dashboard/DateRangePicker';
import { RevenueArtwork } from '../components/dashboard/RevenueArtwork';
import { RevenueChart, StatusChart } from '../components/dashboard/RevenueChart';
import { RecentOrders } from '../components/dashboard/RecentOrders';
import { TopProducts } from '../components/dashboard/TopProducts';
import { colors, money, sectionHeading } from '../theme';

export default function DashboardScreen() {
  const { summary, orders, products, shop } = useSeller();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState(() => dateRange('week'));
  const [preset, setPreset] = useState<Preset>('week');
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const chartY = useRef(0);
  const data = useMemo(() => dashboardData(orders, range), [orders, range]);
  const bestProducts = useMemo(() => topSellingProducts(data.currentOrders, products), [data.currentOrders, products]);
  const twoColumns = width >= 1100;
  const changeLabel = data.change === null ? `Phát sinh doanh thu trong ${data.periodDays} ngày qua` : `${Math.abs(data.change).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}% so với ${data.periodDays} ngày trước`;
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
  return <>
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} style={styles.page} contentContainerStyle={[styles.content, width < 600 && styles.mobileContent]}>
      <View style={styles.quickSection}><Text {...sectionHeading} style={styles.sectionTitle}>Quản lý nhanh</Text><View style={styles.shortcuts}>{shortcuts.map(({ title, Icon, tone, background, disabled, onPress }) => <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={() => { if (title === 'Xem báo cáo') { setRange(dateRange('month')); setPreset('month'); scroll.current?.scrollTo({ y: chartY.current, animated: false }); } else onPress?.(); }} style={({ pressed }) => [styles.shortcut, { width: width >= 900 ? '15.6%' : '31.5%' }, pressed && styles.pressed]}><View style={[styles.shortcutIcon, { backgroundColor: background }]}><Icon size={23} color={tone} strokeWidth={1.8} /></View><Text style={styles.shortcutTitle}>{title}</Text>{disabled && <Text style={styles.comingSoon}>Sắp có</Text>}</Pressable>)}</View></View>
      <View style={styles.hero}>
        <View pointerEvents="none" style={styles.heroShape} />
        <View pointerEvents="none" style={[styles.artwork, width < 600 && styles.mobileArtwork]}><RevenueArtwork /></View>
        <View style={styles.heroContent}>
          <View style={styles.heroHeading}><Text accessibilityRole="header" style={styles.heroTitle}>Tổng quan kinh doanh</Text><DateRangePicker range={range} preset={preset} onChange={(nextRange, nextPreset) => { setRange(nextRange); setPreset(nextPreset); }} /></View>
          {!!shop?.name && <Text style={styles.heroCaption}>{shop.name}</Text>}
          <View style={styles.revenueLabel}><Text style={styles.heroCaption}>Doanh thu đơn hoàn thành</Text><Info size={13} color="#FFE3E4" /></View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={[styles.amount, { maxWidth: width < 600 ? '100%' : '65%' }]}>{money(data.revenue)}</Text>
          <View style={styles.comparison}>{data.change !== null && (data.change < 0 ? <ArrowDown size={13} color="#FFFFFF" /> : <ArrowUp size={13} color="#D3FFAF" />)}<Text style={[styles.comparisonText, data.change !== null && data.change < 0 && styles.heroText]}>{changeLabel}</Text></View>
        </View>
      </View>
      <View onLayout={event => { chartY.current = event.nativeEvent.layout.y; }} style={twoColumns ? styles.middle : styles.stacked}>
        <View style={twoColumns ? styles.analyticsMain : undefined}>
          <RevenueChart key={`${shop?.id}-${range.from}-${range.to}`} days={data.activityDays} />
        </View>
        <View style={twoColumns ? styles.analyticsSide : undefined}>
          <StatusChart statuses={data.statuses} onSelect={status => router.navigate(`/orders?status=${status}`)} />
        </View>
      </View>
      <View style={twoColumns ? [styles.middle, styles.stretchRow] : styles.stacked}>
        <View style={twoColumns ? styles.analyticsMain : undefined}>
          <TopProducts products={bestProducts} style={twoColumns && styles.fillPanel} />
        </View>
        <View style={twoColumns ? styles.analyticsSide : undefined}>
          <View style={[styles.panel, styles.tasksPanel, twoColumns && styles.fillPanel]}><View style={styles.sectionHead}><Text {...sectionHeading} style={styles.sectionTitle}>Việc cần xử lý</Text><Text style={styles.taskBadge}>{summary.pending + summary.ready + summary.lowStock} việc</Text></View><View style={styles.taskList}>{tasks.map(({ title, detail, count, Icon, onPress }, index) => <Pressable key={title} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.task, index > 0 && styles.taskBorder, pressed && styles.pressed]}><View style={styles.taskIcon}><Icon size={21} color="#DF3845" strokeWidth={1.8} /></View><View style={styles.taskBody}><Text style={styles.taskTitle}>{title}</Text><Text style={styles.taskDetail}>{detail}</Text></View><Text style={styles.taskCount}>{count}</Text><ChevronRight size={16} color={colors.muted} /></Pressable>)}</View><Pressable accessibilityRole="button" onPress={() => router.navigate('/orders')} style={({ pressed }) => [styles.taskFooter, pressed && styles.pressed]}><Text style={styles.taskFooterText}>Quản lý tất cả đơn hàng</Text><ArrowRight size={14} color={colors.muted} /></Pressable></View>
        </View>
      </View>
      <RecentOrders orders={data.currentOrders} products={products} />
    </ScrollView>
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
  stretchRow: { alignItems: 'stretch' }, fillPanel: { flex: 1 },
  middle: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' }, analyticsMain: { flex: 1.7, minWidth: 0, gap: 16 }, analyticsSide: { flex: 1, minWidth: 0, gap: 16 }, stacked: { gap: 16 }, panel: { padding: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E9EAF1', borderRadius: 12, boxShadow: '0 3px 14px rgba(35, 39, 65, 0.03)' }, tasksPanel: { minWidth: 0 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }, sectionTitle: { color: colors.text, fontSize: 16, lineHeight: 23, fontWeight: '700', letterSpacing: -.3 }, taskBadge: { backgroundColor: '#FFE8EB', color: '#C62637', borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: '600' },
  taskList: { marginTop: 10 }, task: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 }, taskBorder: { borderTopWidth: 1, borderTopColor: '#F0F0F6' }, taskIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFECEF', alignItems: 'center', justifyContent: 'center' }, taskBody: { flex: 1, gap: 3 }, taskTitle: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.text }, taskDetail: { fontSize: 11, lineHeight: 16, color: colors.muted }, taskCount: { fontSize: 18, fontWeight: '700', color: '#D82B3C', fontVariant: ['tabular-nums'] },
  taskFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, marginBottom: -10 }, taskFooterText: { fontSize: 11, color: colors.muted },
  quickSection: { gap: 12 }, shortcuts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }, shortcut: { alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 112, paddingHorizontal: 8, paddingVertical: 16, backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: '#ECECF3', boxShadow: '0 3px 12px rgba(35, 39, 65, 0.025)' }, shortcutIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }, shortcutTitle: { fontSize: 12, lineHeight: 18, fontWeight: '500', color: colors.text, textAlign: 'center' }, comingSoon: { fontSize: 10, color: colors.muted, lineHeight: 12 },
  pressed: { opacity: .75 },
});
