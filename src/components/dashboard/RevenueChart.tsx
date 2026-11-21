import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ChartNoAxesCombined } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import type { RevenueDay } from '../../features/dashboard';
import { colors, money } from '../../theme';

export function RevenueChart({ days }: { days: RevenueDay[] }) {
  const [plotWidth, setPlotWidth] = useState(300);
  const maximum = Math.max(1000000, ...days.map(day => day.revenue));
  const ceiling = Math.ceil(maximum / 1000000) * 1000000;
  const hasRevenue = days.some(day => day.revenue > 0);
  const points = days.map((day, index) => `${index * 600 / (days.length - 1)},${160 - day.revenue / ceiling * 150}`);
  const curve = `M${points.join(' L')}`;
  const tickCount = Math.min(7, Math.max(3, Math.floor(plotWidth / 55)));
  const dateIndices = Array.from({ length: tickCount }, (_, index) => Math.round(index * (days.length - 1) / (tickCount - 1)));
  return <View accessibilityLabel={`Doanh thu theo ngày: ${days.map(day => `${day.date}: ${money(day.revenue)}`).join('; ')}`} style={styles.chart}>
    <View style={styles.plotRow}>
      <View style={styles.axis}>{[1, .75, .5, .25, 0].map(fraction => <Text key={fraction} style={styles.tick}>{money(ceiling * fraction)}</Text>)}</View>
      <View onLayout={event => setPlotWidth(event.nativeEvent.layout.width)} style={styles.plot}>
        <Svg width="100%" height="100%" viewBox="0 0 600 170" preserveAspectRatio="none" accessible={Platform.OS === 'web' ? undefined : false} aria-hidden={true}>
          <Defs><LinearGradient id="revenue-area" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#EF4444" stopOpacity=".2" /><Stop offset="1" stopColor="#EF4444" stopOpacity="0" /></LinearGradient></Defs>
          {[10, 47.5, 85, 122.5, 160].map(y => <Line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#ECEEF3" strokeDasharray="3 4" />)}
          {hasRevenue && <><Path d={`${curve} L600,170 L0,170 Z`} fill="url(#revenue-area)" /><Path d={curve} fill="none" stroke="#EF4444" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></>}
        </Svg>
        {!hasRevenue && <View style={styles.empty}><View style={styles.emptyIcon}><ChartNoAxesCombined size={28} color="#F17C83" strokeWidth={1.5} /></View><Text style={styles.emptyTitle}>Chưa có dữ liệu doanh thu</Text><Text style={styles.emptyText}>Khi có đơn hàng hoàn thành, biểu đồ sẽ hiển thị tại đây.</Text></View>}
      </View>
    </View>
    <View style={styles.dates}>{dateIndices.map(index => <Text key={days[index].date} style={styles.tick}>{days[index].date.slice(8)}/{days[index].date.slice(5, 7)}</Text>)}</View>
    <Text style={styles.note}>Theo ngày tạo đơn đã hoàn thành · Chưa gồm phí giao hàng</Text>
  </View>;
}

const styles = StyleSheet.create({
  chart: { gap: 10, marginTop: 18 },
  plotRow: { flexDirection: 'row', height: 184, gap: 10 },
  axis: { justifyContent: 'space-between', paddingVertical: 4 },
  tick: { fontSize: 10, lineHeight: 14, color: '#818595', fontVariant: ['tabular-nums'] },
  plot: { flex: 1, minWidth: 0 },
  empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 8 },
  emptyIcon: { width: 46, height: 46, borderRadius: 9, backgroundColor: '#FFF0F0', borderWidth: 1, borderColor: '#FFE0E2', alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  emptyTitle: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 10, lineHeight: 16, color: colors.muted, textAlign: 'center', maxWidth: 270 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginLeft: 72 },
  note: { fontSize: 11, lineHeight: 17, color: colors.muted, marginTop: 3 },
});
