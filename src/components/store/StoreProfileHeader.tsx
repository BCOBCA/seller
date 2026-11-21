import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BadgeCheck, CalendarDays, Camera, Store, Users } from 'lucide-react-native';
import type { StoreProfile } from '../../features/store-profile';
import { safeProfileUrl } from '../../features/store-profile';
import { colors } from '../../theme';

export function StoreProfileHeader({ profile, blocked, onImage }: {
  profile: StoreProfile; blocked: boolean;
  onImage: (kind: 'logoUrl' | 'coverUrl') => void;
}) {
  const small = useWindowDimensions().width < 700;
  const cover = !!profile.coverUrl && safeProfileUrl(profile.coverUrl);
  const logo = !!profile.logoUrl && safeProfileUrl(profile.logoUrl);
  const joined = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(profile.createdAt));
  return <View style={styles.header}>
    <View style={[styles.cover, small && styles.smallCover]}>
      <Image accessible={false} source={cover ? { uri: profile.coverUrl } : require('../../../assets/store-cover-commerce.png')} style={styles.coverImage} resizeMode="cover" />
      {!cover && <View pointerEvents="none" style={styles.defaultTint} />}
      <Pressable accessibilityRole="button" accessibilityLabel="Thay đổi ảnh bìa" disabled={blocked} onPress={() => onImage('coverUrl')} style={({ pressed }) => [styles.coverAction, pressed && styles.pressed]}><Camera size={15} color={colors.text} /><Text style={styles.buttonText}>Thay đổi ảnh bìa</Text></Pressable>
    </View>
    <View style={[styles.identity, small && styles.smallIdentity]}>
      <View style={[styles.avatar, small && styles.smallAvatar]}>{logo ? <Image accessibilityLabel="Logo cửa hàng" source={{ uri: profile.logoUrl }} style={styles.logo} resizeMode="cover" /> : <Store size={small ? 38 : 48} color="#E5232D" strokeWidth={2.1} />}<Pressable accessibilityRole="button" accessibilityLabel="Thay đổi logo cửa hàng" disabled={blocked} onPress={() => onImage('logoUrl')} style={({ pressed }) => [styles.camera, pressed && styles.pressed]}><Camera size={13} color={colors.surface} /></Pressable></View>
      <View style={[styles.identityBody, small && styles.smallBody]}>
        <View style={styles.nameLine}><Text accessibilityRole="header" style={styles.name}>{profile.name}</Text><View style={styles.badges}><View style={styles.activeBadge}><View style={styles.dot} /><Text style={styles.activeText}>Đang hoạt động</Text></View><View style={[styles.verifiedBadge, !profile.isVerified && styles.unverifiedBadge]}><BadgeCheck size={13} color={profile.isVerified ? '#1671E8' : colors.muted} /><Text style={[styles.verifiedText, !profile.isVerified && styles.unverifiedText]}>{profile.isVerified ? 'Đã xác minh' : 'Chưa xác minh'}</Text></View></View></View>
        <View style={styles.meta}><View style={styles.metaItem}><Users size={14} color={colors.muted} /><Text style={styles.metaText}>{profile.followerCount.toLocaleString('vi-VN')} người theo dõi</Text></View><View style={styles.metaDivider} /><View style={styles.metaItem}><CalendarDays size={14} color={colors.muted} /><Text style={styles.metaText}>Tham gia: {joined}</Text></View></View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  header: { borderRadius: 14, backgroundColor: colors.surface, boxShadow: '0 3px 14px rgba(29,39,62,.055)' },
  cover: { height: 260, borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: 'hidden', backgroundColor: '#EDCFCB' }, smallCover: { height: 160 }, coverImage: { width: '100%', height: '100%' }, defaultTint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,.3)' },
  coverAction: { position: 'absolute', right: 18, top: 16, minHeight: 36, borderRadius: 7, paddingHorizontal: 12, backgroundColor: '#FFFFFFF2', flexDirection: 'row', alignItems: 'center', gap: 7, boxShadow: '0 2px 6px rgba(0,0,0,.08)' },
  identity: { minHeight: 100, flexDirection: 'row', alignItems: 'center', padding: 20, paddingLeft: 156, gap: 16 }, smallIdentity: { paddingLeft: 16, paddingRight: 16, paddingBottom: 16, paddingTop: 54, flexDirection: 'column', alignItems: 'stretch', gap: 16 },
  avatar: { position: 'absolute', left: 28, top: -38, width: 112, height: 112, backgroundColor: '#FFE5E5', borderRadius: 22, borderWidth: 3, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 8px rgba(45,26,30,.1)' }, smallAvatar: { width: 86, height: 86, left: 16, top: -38, borderRadius: 18 }, logo: { width: '100%', height: '100%', borderRadius: 18 },
  camera: { position: 'absolute', bottom: 2, right: 2, borderRadius: 20, backgroundColor: '#282A32', borderWidth: 2, borderColor: colors.surface, width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  identityBody: { flex: 1, minWidth: 0, gap: 10 }, smallBody: { gap: 10 }, nameLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }, name: { fontSize: 20, lineHeight: 27, fontWeight: '800', letterSpacing: -.5, color: '#171922', flexShrink: 1 }, badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  activeBadge: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: '#E7F6E9', flexDirection: 'row', alignItems: 'center', gap: 5 }, activeText: { color: '#207D36', fontSize: 10, fontWeight: '600' }, dot: { width: 6, height: 6, backgroundColor: '#22A445', borderRadius: 4 },
  verifiedBadge: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#E9F0FF', flexDirection: 'row', alignItems: 'center', gap: 4 }, verifiedText: { color: '#205FAC', fontSize: 10, fontWeight: '600' }, unverifiedBadge: { backgroundColor: '#F0F1F5' }, unverifiedText: { color: colors.muted },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }, metaItem: { flexDirection: 'row', alignItems: 'center', gap: 7 }, metaText: { color: colors.muted, fontSize: 11, lineHeight: 17 }, metaDivider: { height: 13, width: 1, backgroundColor: colors.border },
  buttonText: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: colors.text }, pressed: { opacity: .7 },
});
