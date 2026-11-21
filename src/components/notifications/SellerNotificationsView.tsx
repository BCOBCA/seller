import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Bell, BellOff, Check, ChevronDown, ChevronRight, Clock3, Megaphone, Package, Store, type LucideIcon } from 'lucide-react-native';
import { colors, dateTime } from '../../theme';
import { filterSellerNotifications, sellerNotificationCategory, sellerNotificationCounts, sellerNotificationTarget, type SellerNotification, type SellerNotificationCategory, type SellerNotificationSort, type SellerNotificationStatus } from '../../features/notifications';

type Props = {
  items?: SellerNotification[]; loading?: boolean; busy?: boolean; error?: string;
  category: SellerNotificationCategory; status: SellerNotificationStatus; sort: SellerNotificationSort; page: number;
  onCategory: (value: SellerNotificationCategory) => void; onStatus: (value: SellerNotificationStatus) => void;
  onSort: (value: SellerNotificationSort) => void; onPage: (value: number) => void;
  onOpen: (item: SellerNotification) => void; onReadAll: () => void; onRetry: () => void;
};
const categories: { key: SellerNotificationCategory; label: string; Icon: LucideIcon }[] = [
  { key: 'all', label: 'Tất cả thông báo', Icon: Bell }, { key: 'orders', label: 'Đơn hàng', Icon: Package },
  { key: 'store', label: 'Cửa hàng', Icon: Store }, { key: 'products', label: 'Sản phẩm', Icon: Package }, { key: 'system', label: 'Hệ thống', Icon: Megaphone },
];
const icons = { orders: Package, store: Store, products: Package, system: Megaphone };

export function SellerNotificationsView(p: Props) {
  const { width } = useWindowDimensions();
  const wide = width >= 900, compact = width < 600;
  const [sortOpen, setSortOpen] = useState(false);
  const items = p.items ?? [], counts = sellerNotificationCounts(items);
  const selectedItems = filterSellerNotifications(items, p.category, 'all', p.sort);
  const unread = selectedItems.filter(item => !item.readAt).length;
  const totalUnread = items.filter(item => !item.readAt).length;
  const filtered = filterSellerNotifications(items, p.category, p.status, p.sort);
  const pages = Math.max(1, Math.ceil(filtered.length / 10)), page = Math.min(p.page, pages);
  const blocked = !!p.busy || !!p.loading;
  const controls = categories.map(({ key, label, Icon }) => {
    const selected = p.category === key;
    return <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => p.onCategory(key)} style={({ pressed }) => [s.category, { minHeight: wide ? 40 : 44, backgroundColor: selected ? '#FFE5E7' : 'transparent', opacity: pressed ? 0.65 : 1 }]}>
      <Icon size={18} color={selected ? colors.primaryInk : colors.text} strokeWidth={1.8} aria-hidden />
      <Text numberOfLines={1} style={{ flex: wide ? 1 : undefined, color: selected ? colors.primaryInk : colors.text, fontSize: 12, fontWeight: selected ? '700' : '500' }}>{label}</Text>
      {counts[key] > 0 && <View accessibilityLabel={`${counts[key]} thông báo chưa đọc`} style={[s.counter, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : '#F1A1A7' }]}><Text style={{ fontSize: 11, color: selected ? colors.surface : colors.primaryInk, fontWeight: '600' }}>{counts[key]}</Text></View>}
    </Pressable>;
  });
  return <ScrollView style={{ flex: 1, backgroundColor: colors.background }} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: '100%', maxWidth: 1440, alignSelf: 'center', padding: compact ? 8 : 16 }}>
    <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'flex-start', gap: 12 }}>
      <View style={[s.panel, { width: wide ? 220 : '100%', padding: wide ? 12 : 6, gap: 12 }]}>
        {wide && <Text accessibilityRole="header" aria-level={2} style={{ fontSize: 16, color: colors.text, fontWeight: '700', padding: 2 }}>Thông báo</Text>}
        {wide ? <View accessibilityRole="tablist" accessibilityLabel="Danh mục thông báo" style={{ gap: 2 }}>{controls}</View> : <ScrollView horizontal showsHorizontalScrollIndicator={false}><View accessibilityRole="tablist" accessibilityLabel="Danh mục thông báo" style={{ flexDirection: 'row', gap: 4 }}>{controls}</View></ScrollView>}
      </View>
      <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 12 }}>
        <View style={[s.panel, { padding: compact ? 12 : 16, flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'flex-start' : 'center', gap: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: compact ? undefined : 1, minWidth: 0 }}><Bell size={26} color={colors.primaryInk} strokeWidth={1.8} aria-hidden /><View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" aria-level={1} style={s.title}>Thông báo</Text><Text style={s.subtitle}>Cập nhật trạng thái đơn hàng, cửa hàng và các thông tin quan trọng dành cho người bán.</Text></View></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Đánh dấu tất cả đã đọc" accessibilityState={{ disabled: blocked || !totalUnread }} disabled={blocked || !totalUnread} onPress={p.onReadAll} style={({ pressed }) => [s.readAll, { opacity: blocked || !totalUnread ? 0.45 : pressed ? 0.65 : 1 }]}><Check size={15} color={colors.primaryInk} aria-hidden /><Text style={{ fontSize: 12, fontWeight: '600', color: colors.primaryInk }}>{p.busy ? 'Đang cập nhật…' : 'Đánh dấu tất cả đã đọc'}</Text></Pressable>
        </View>
        <View style={[s.panel, { padding: compact ? 10 : 12, gap: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, zIndex: 2 }}>
            <View accessibilityRole="tablist" accessibilityLabel="Trạng thái thông báo" style={{ flexDirection: 'row', gap: compact ? 6 : 8 }}>
              {([{ key: 'all', label: 'Tất cả' }, { key: 'unread', label: unread > 0 ? `Chưa đọc (${unread})` : 'Chưa đọc' }, { key: 'read', label: 'Đã đọc' }] as const).map(({ key, label }) => <Pressable key={key} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: p.status === key }} onPress={() => p.onStatus(key)} style={({ pressed }) => [s.pill, { paddingHorizontal: compact ? 12 : 16, backgroundColor: p.status === key ? colors.primary : '#F1F2F5', opacity: pressed ? 0.65 : 1 }]}><Text style={{ color: p.status === key ? colors.surface : colors.text, fontSize: 12, fontWeight: '700' }}>{label}</Text></Pressable>)}
            </View>
            <View style={{ position: 'relative', zIndex: 3 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Sắp xếp thông báo" accessibilityState={{ expanded: sortOpen }} onPress={() => setSortOpen(!sortOpen)} style={[s.pill, { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, backgroundColor: '#F1F2F5' }]}><Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>{p.sort === 'newest' ? 'Mới nhất' : 'Cũ nhất'}</Text><ChevronDown size={15} color={colors.muted} aria-hidden /></Pressable>
              {sortOpen && <View style={[s.panel, { position: 'absolute', right: 0, top: 42, minWidth: 140, padding: 4, borderWidth: 1, borderColor: colors.border, boxShadow: '0 6px 20px rgba(25,28,40,.1)' }]}>{(['newest', 'oldest'] as const).map(sort => <Pressable key={sort} accessibilityRole="button" accessibilityLabel={sort === 'newest' ? 'Mới nhất' : 'Cũ nhất'} onPress={() => { p.onSort(sort); setSortOpen(false); }} style={{ minHeight: 40, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}><Text style={{ fontSize: 12, color: colors.text }}>{sort === 'newest' ? 'Mới nhất' : 'Cũ nhất'}</Text>{p.sort === sort && <Check size={14} color={colors.primaryInk} aria-hidden />}</Pressable>)}</View>}
            </View>
          </View>
          {!!p.error && <View style={{ gap: 6 }}><Text accessibilityRole="alert" style={{ fontSize: 13, color: colors.primaryInk }}>{p.error}</Text><Pressable accessibilityRole="button" accessibilityLabel="Thử lại" disabled={blocked} onPress={p.onRetry} style={{ minHeight: 40, justifyContent: 'center' }}><Text style={{ color: colors.primaryInk, fontSize: 13, fontWeight: '600' }}>Thử lại</Text></Pressable></View>}
          {p.loading && !p.items ? <View accessibilityLabel="Đang tải thông báo" style={{ gap: 8 }}>{[0, 1, 2].map(index => <View key={index} style={{ height: 80, borderRadius: 10, backgroundColor: '#F3F4F7' }} />)}</View> : <View accessibilityRole="list" accessibilityLabel="Danh sách thông báo" style={{ gap: 8 }}>
            {filtered.slice((page - 1) * 10, page * 10).map(item => {
              const isUnread = !item.readAt, Icon = icons[sellerNotificationCategory(item)], target = sellerNotificationTarget(item);
              return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.title}, ${isUnread ? 'Chưa đọc' : 'Đã đọc'}`} accessibilityState={{ disabled: blocked }} disabled={blocked} onPress={() => p.onOpen(item)} style={({ pressed }) => [s.row, { paddingHorizontal: compact ? 8 : 10, gap: compact ? 8 : 12, backgroundColor: isUnread ? '#FFF4F5' : colors.surface, borderColor: isUnread ? 'transparent' : colors.border, opacity: pressed ? 0.65 : 1 }]}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: isUnread ? colors.primary : 'transparent' }} />
                <View style={{ width: compact ? 36 : 42, height: compact ? 36 : 42, borderRadius: 11, backgroundColor: isUnread ? '#FFE2E5' : '#F1F2F5', alignItems: 'center', justifyContent: 'center' }}><Icon size={compact ? 23 : 26} color={isUnread ? colors.primaryInk : colors.muted} strokeWidth={1.7} aria-hidden /></View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}><Text style={{ fontSize: 13, lineHeight: 19, fontWeight: '700', color: colors.text }}>{item.title}</Text><Text style={{ fontSize: 12, lineHeight: 18, color: '#505561' }}>{item.body}</Text><View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}><Clock3 size={12} color={colors.muted} aria-hidden /><Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>{dateTime(item.createdAt)}</Text>{compact && <Text style={{ fontSize: 11, color: isUnread ? colors.primaryInk : colors.muted }}>· {isUnread ? 'Mới' : 'Đã đọc'}</Text>}</View></View>
                {!compact && <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: isUnread ? '#FFE3E6' : '#ECEEF2' }}><Text style={{ fontSize: 11, fontWeight: '700', color: isUnread ? colors.primaryInk : colors.muted }}>{isUnread ? 'Mới' : 'Đã đọc'}</Text></View>}
                {target ? <ChevronRight size={18} color={colors.text} aria-hidden /> : <Check size={16} color={isUnread ? colors.primaryInk : colors.muted} aria-hidden />}
              </Pressable>;
            })}
            {!p.error && filtered.length === 0 && <View style={{ paddingVertical: 40, paddingHorizontal: 12, alignItems: 'center', gap: 10 }}><BellOff size={30} color={colors.muted} aria-hidden /><Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>Chưa có thông báo{p.status === 'unread' ? ' chưa đọc' : ''}</Text><Text style={s.subtitle}>Các cập nhật mới sẽ xuất hiện tại đây.</Text></View>}
          </View>}
          {pages > 1 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 16 }}><Pressable accessibilityRole="button" accessibilityLabel="Trang thông báo trước" disabled={page <= 1} onPress={() => p.onPage(page - 1)} style={{ minHeight: 40, justifyContent: 'center', opacity: page <= 1 ? 0.4 : 1 }}><Text style={{ fontSize: 12, color: colors.text }}>Trước</Text></Pressable><Text style={{ fontSize: 12, color: colors.muted }}>{page} / {pages}</Text><Pressable accessibilityRole="button" accessibilityLabel="Trang thông báo sau" disabled={page >= pages} onPress={() => p.onPage(page + 1)} style={{ minHeight: 40, justifyContent: 'center', opacity: page >= pages ? 0.4 : 1 }}><Text style={{ fontSize: 12, color: colors.text }}>Sau</Text></Pressable></View>}
          {p.loading && !!p.items && <Text accessibilityLiveRegion="polite" style={s.subtitle}>Đang cập nhật thông báo…</Text>}
        </View>
      </View>
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  panel: { backgroundColor: colors.surface, borderRadius: 11 },
  category: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 8 },
  counter: { minWidth: 22, height: 22, paddingHorizontal: 5, borderWidth: 1, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  title: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' }, subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  readAll: { minHeight: 36, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#EC6971', borderRadius: 20 },
  pill: { minHeight: 36, justifyContent: 'center', borderRadius: 20 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, minHeight: 80, borderWidth: 1, borderRadius: 10 },
});
