import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Settings } from 'lucide-react-native';
import { useSeller } from '../features/store';
import { NotificationBell } from './NotificationBell';
import { DESKTOP_HEADER_WIDTH, sellerTabs } from '../navigation/tabs';
import { colors } from '../theme';

export function MobileNavigation() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { hasUnreadNotifications } = useSeller();
  if (width >= DESKTOP_HEADER_WIDTH) return null;
  const settingsActive = pathname === '/settings' || pathname === '/warehouse-addresses' || pathname === '/wallet' || pathname === '/withdrawals';
  const notificationsActive = pathname === '/notifications';
  return <View role="navigation" accessibilityLabel="Điều hướng Seller trên di động" style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
    {sellerTabs.map(({ href, title, Icon, detailPrefix }) => {
      const active = pathname === href || (!!detailPrefix && pathname.startsWith(detailPrefix)) || (href === '/products' && pathname === '/reviews') || (href === '/orders' && (pathname === '/return-requests' || pathname.startsWith('/return-request/')));
      return <Link key={href} href={href} asChild aria-current={active ? 'page' : undefined}>
        <Pressable accessibilityRole="link" accessibilityLabel={title} style={StyleSheet.flatten([styles.tab, active && styles.active])}>
          <Icon size={22} color={active ? colors.primaryInk : colors.muted} strokeWidth={1.7} />
          <Text numberOfLines={1} style={[styles.label, active && styles.activeLabel]}>{title}</Text>
        </Pressable>
      </Link>;
    })}
    <Link href="/notifications" asChild aria-current={notificationsActive ? 'page' : undefined}>
      <Pressable accessibilityRole="link" accessibilityLabel={hasUnreadNotifications ? 'Thông báo, có thông báo chưa đọc' : 'Thông báo'} style={StyleSheet.flatten([styles.tab, notificationsActive && styles.active])}>
        <NotificationBell unread={hasUnreadNotifications} mobile color={notificationsActive ? colors.primaryInk : colors.muted} />
        <Text numberOfLines={1} style={[styles.label, notificationsActive && styles.activeLabel]}>Thông báo</Text>
      </Pressable>
    </Link>
    <Link href="/settings" asChild aria-current={settingsActive ? 'page' : undefined}>
      <Pressable accessibilityRole="link" accessibilityLabel="Cài đặt" style={StyleSheet.flatten([styles.tab, settingsActive && styles.active])}>
        <Settings size={22} color={settingsActive ? colors.primaryInk : colors.muted} strokeWidth={1.7} />
        <Text numberOfLines={1} style={[styles.label, settingsActive && styles.activeLabel]}>Cài đặt</Text>
      </Pressable>
    </Link>
  </View>;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', flexShrink: 0, paddingTop: 4, paddingHorizontal: 4, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  tab: { flex: 1, minWidth: 0, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 5 },
  label: { fontSize: 10, lineHeight: 14, fontWeight: '600', textAlign: 'center', color: colors.muted },
  active: { backgroundColor: colors.primarySoft }, activeLabel: { color: colors.primaryInk },
});
