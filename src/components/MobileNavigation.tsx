import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Link, router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, MoreHorizontal, Settings } from 'lucide-react-native';
import { useSeller } from '../features/store';
import { NotificationBell } from './NotificationBell';
import { DESKTOP_HEADER_WIDTH, sellerTabs } from '../navigation/tabs';
import { colors } from '../theme';

const mainTabs = sellerTabs.filter(tab => tab.name === 'index' || tab.name === 'orders' || tab.name === 'messages');
const moreTabs = [...sellerTabs.filter(tab => tab.name === 'products' || tab.name === 'affiliate' || tab.name === 'store'),
  { href: '/settings', title: 'Cài đặt', Icon: Settings, detailPrefix: undefined } as const];
function isActive(pathname: string, href: string, detailPrefix?: string) {
  return pathname === href || !!detailPrefix && pathname.startsWith(detailPrefix)
    || href === '/products' && pathname === '/reviews'
    || href === '/orders' && (pathname === '/return-requests' || pathname.startsWith('/return-request/'))
    || href === '/store' && (pathname === '/vouchers' || pathname.startsWith('/voucher/'))
    || href === '/settings' && ['/warehouse-addresses', '/wallet', '/withdrawals', '/seller-regulations'].includes(pathname);
}

export function MobileNavigation() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { hasUnreadNotifications } = useSeller();
  if (width >= DESKTOP_HEADER_WIDTH) return null;
  return <MobileNavigationBar key={pathname} pathname={pathname} bottomInset={insets.bottom} unread={hasUnreadNotifications} />;
}

function MobileNavigationBar({ pathname, bottomInset, unread }: { pathname: string; bottomInset: number; unread: boolean }) {
  const [open, setOpen] = useState(false);
  const notificationsActive = pathname === '/notifications';
  const moreActive = moreTabs.some(tab => isActive(pathname, tab.href, tab.detailPrefix));
  return <><View role="navigation" accessibilityLabel="Điều hướng Seller trên di động" style={[styles.bar, { paddingBottom: Math.max(bottomInset, 8) }]}>
    {mainTabs.map(({ href, title, Icon, detailPrefix }) => {
      const active = isActive(pathname, href, detailPrefix);
      return <Link key={href} href={href} asChild aria-current={active ? 'page' : undefined}>
        <Pressable accessibilityRole="link" accessibilityLabel={title} accessibilityState={{ selected: active }} style={StyleSheet.flatten([styles.tab, active && styles.active])}>
          <Icon size={22} color={active ? colors.primaryInk : colors.muted} strokeWidth={1.7} />
          <Text numberOfLines={1} style={[styles.label, active && styles.activeLabel]}>{title}</Text>
        </Pressable>
      </Link>;
    })}
    <Link href="/notifications" asChild aria-current={notificationsActive ? 'page' : undefined}>
      <Pressable accessibilityRole="link" accessibilityLabel={unread ? 'Thông báo, có thông báo chưa đọc' : 'Thông báo'} accessibilityState={{ selected: notificationsActive }} style={StyleSheet.flatten([styles.tab, notificationsActive && styles.active])}>
        <NotificationBell unread={unread} mobile color={notificationsActive ? colors.primaryInk : colors.muted} />
        <Text numberOfLines={1} style={[styles.label, notificationsActive && styles.activeLabel]}>Thông báo</Text>
      </Pressable>
    </Link>
    <Pressable accessibilityRole="button" accessibilityLabel="Thêm" accessibilityState={{ expanded: open, selected: moreActive }} onPress={() => setOpen(true)} style={[styles.tab, (moreActive || open) && styles.active]}>
      <MoreHorizontal size={23} color={moreActive || open ? colors.primaryInk : colors.muted} />
      <Text style={[styles.label, (moreActive || open) && styles.activeLabel]}>Thêm</Text>
    </Pressable>
  </View>
    {open && <SellerMoreMenu pathname={pathname} bottomInset={bottomInset} onClose={() => setOpen(false)} />}
  </>;
}

export function SellerMoreMenu({ pathname, bottomInset, onClose }: { pathname: string; bottomInset: number; onClose: () => void }) {
  return <Modal transparent visible animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng nền menu thêm" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View role="dialog" accessibilityViewIsModal accessibilityLabel="Chức năng khác" style={[styles.sheet, { paddingBottom: Math.max(bottomInset, 16) }]}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }}>
          {moreTabs.map(({ href, title, Icon, detailPrefix }) => {
            const active = isActive(pathname, href, detailPrefix);
            return <Pressable key={href} accessibilityRole="link" accessibilityLabel={title} accessibilityState={{ selected: active }} onPress={() => { onClose(); router.push(href); }} style={({ pressed }) => [styles.menuItem, active && styles.active, { opacity: pressed ? .65 : 1 }]}>
              <View style={styles.menuIcon}><Icon size={21} color={colors.primaryInk} strokeWidth={1.7} /></View><Text style={[styles.menuLabel, active && styles.activeLabel]}>{title}</Text><ChevronRight size={17} color={colors.muted} />
            </Pressable>;
          })}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', flexShrink: 0, paddingTop: 6, paddingHorizontal: 6, gap: 3, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  tab: { flex: 1, minWidth: 0, minHeight: 54, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 5 },
  label: { fontSize: 11, lineHeight: 15, fontWeight: '600', textAlign: 'center', color: colors.muted },
  active: { backgroundColor: colors.primarySoft }, activeLabel: { color: colors.primaryInk },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#24242B66' },
  sheet: { width: '100%', maxWidth: 600, alignSelf: 'center', maxHeight: '80%', borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.surface, paddingHorizontal: 18, paddingTop: 10 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 18 },
  menuItem: { minHeight: 60, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 10, marginBottom: 4 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
});
