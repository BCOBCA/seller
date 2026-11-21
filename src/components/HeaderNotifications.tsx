import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { useSeller } from '../features/store';
import { NotificationBell } from './NotificationBell';
import { colors } from '../theme';
export { default as NotificationsPage } from '../screens/NotificationsScreen';

export function HeaderNotifications() {
  const active = usePathname() === '/notifications';
  const { hasUnreadNotifications } = useSeller();
  return <Link href="/notifications" asChild aria-current={active ? 'page' : undefined}>
    <Pressable accessibilityRole="link" accessibilityLabel={hasUnreadNotifications ? 'Thông báo, có thông báo chưa đọc' : 'Thông báo'} style={StyleSheet.flatten([styles.trigger, active && styles.active])}>
      <NotificationBell unread={hasUnreadNotifications} color={colors.surface} />
      <Text numberOfLines={1} style={styles.triggerLabel}>Thông báo</Text>
    </Pressable>
  </Link>;
}

const styles = StyleSheet.create({
  trigger: { flex: 1, maxWidth: 104, minWidth: 80, height: 48, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 4 },
  active: { backgroundColor: '#FFFFFF24' },
  triggerLabel: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: colors.surface, textAlign: 'center' },
});
