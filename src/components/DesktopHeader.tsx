import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Link, usePathname } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { HeaderNotifications } from './HeaderNotifications';
import { DESKTOP_HEADER_WIDTH, sellerTabs } from '../navigation/tabs';
import { colors } from '../theme';

export function DesktopHeader() {
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const settingsActive = pathname === '/settings' || pathname === '/warehouse-addresses' || pathname === '/wallet' || pathname === '/withdrawals';
  if (width < DESKTOP_HEADER_WIDTH) return null;

  return (
    <View style={styles.header}>
      <View style={styles.inner}>
        <Link href="/" asChild>
          <Pressable accessibilityRole="link" accessibilityLabel="Báo chí Online BCA Seller - Tổng quan" style={styles.brand}>
            <View style={styles.logoFrame}>
              <Image source={require('../../assets/logo-baochi.png')} resizeMode="contain" style={styles.logo} />
            </View>
            <View style={styles.brandText}>
              <Text numberOfLines={1} style={styles.name}>Báo chí Online BCA</Text>
              <Text style={styles.seller}>KÊNH NGƯỜI BÁN</Text>
            </View>
          </Pressable>
        </Link>
        <View role="navigation" accessibilityLabel="Điều hướng Seller" style={styles.navigation}>
          {sellerTabs.map(({ href, title, Icon, detailPrefix }) => {
            const active = pathname === href || (!!detailPrefix && pathname.startsWith(detailPrefix)) || (href === '/products' && pathname === '/reviews') || (href === '/orders' && (pathname === '/return-requests' || pathname.startsWith('/return-request/')));
            return (
              <Link key={href} href={href} asChild aria-current={active ? 'page' : undefined}>
                <Pressable accessibilityRole="link" accessibilityLabel={title} style={StyleSheet.flatten([styles.tab, active && styles.activeTab])}>
                  <Icon size={22} color={colors.surface} strokeWidth={1.7} />
                  <Text numberOfLines={1} style={[styles.tabLabel, active && { fontWeight: '700' }]}>{title}</Text>
                </Pressable>
              </Link>
            );
          })}
          <HeaderNotifications />
          <Link href="/settings" aria-current={settingsActive ? 'page' : undefined} asChild><Pressable accessibilityRole="link" accessibilityLabel="Cài đặt" style={StyleSheet.flatten([styles.tab, settingsActive && styles.activeTab])}><Settings size={22} color={colors.surface} strokeWidth={1.7} /><Text numberOfLines={1} style={styles.tabLabel}>Cài đặt</Text></Pressable></Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.primary },
  inner: { width: '100%', paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, flexShrink: 0 },
  logoFrame: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden' },
  logo: { width: '100%', height: '100%', transform: [{ scale: 1.12 }, { translateY: 0.5 }] },
  brandText: { gap: 3 },
  name: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: colors.surface },
  seller: { fontSize: 10, lineHeight: 14, letterSpacing: 1.1, fontWeight: '600', color: colors.surface },
  navigation: { flex: 1, maxWidth: 900, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', gap: 8 },
  tab: { flex: 1, maxWidth: 104, minWidth: 80, height: 48, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 4 },
  activeTab: { backgroundColor: '#FFFFFF24' },
  tabLabel: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: colors.surface, textAlign: 'center' },
});
