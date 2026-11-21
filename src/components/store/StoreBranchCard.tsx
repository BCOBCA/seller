import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Crown, MapPin, MoreHorizontal, Pencil, Phone, RotateCcw, Store, Trash2, Truck } from 'lucide-react-native';
import type { StoreBranch } from '../../features/store-profile';
import { colors } from '../../theme';

export function StoreBranchCard({ branch, disabled = false, onEdit, onMore, expanded = false, readOnly = false }: {
  branch: StoreBranch; disabled?: boolean; onEdit?: () => void; onMore?: () => void; expanded?: boolean; readOnly?: boolean;
}) {
  const small = useWindowDimensions().width < 600;
  return <View style={[styles.card, branch.isMain && styles.main, !branch.isActive && styles.inactive, small && styles.mobile]}>
    <View style={[styles.storeIcon, branch.isMain && styles.mainIcon, small && styles.mobileIcon]}><Store size={27} strokeWidth={1.7} color={branch.isMain ? '#ED1426' : '#666B7C'} /></View>
    <View style={styles.content}>
      <View style={styles.heading}>
        <Text style={styles.name}>{branch.name}</Text>
        {branch.isMain && <View style={styles.badge}><Crown size={13} color="#E5192A" fill="#E5192A" /><Text style={styles.badgeText}>Chi nhánh chính</Text></View>}
        {!branch.isActive && <Text style={styles.status}>Ngừng hoạt động</Text>}
      </View>
      <View style={styles.detail}><View style={styles.detailIcon}><MapPin size={17} color="#F0192D" /></View><Text selectable style={styles.detailText}>{[branch.address, branch.wardName, branch.provinceName].filter(Boolean).join(', ')}</Text></View>
      <View style={styles.detail}><View style={styles.detailIcon}><Phone size={16} color="#F0192D" /></View><Text selectable style={styles.detailText}>{branch.phone || 'Chưa có số điện thoại'}</Text></View>
      {(branch.isPickup || branch.isReturn) && <View style={styles.roles}>
        {branch.isPickup && <View style={styles.roleBadge}><Truck size={13} color={colors.primaryInk} /><Text style={styles.roleText}>Địa chỉ lấy hàng</Text></View>}
        {branch.isReturn && <View style={styles.roleBadge}><RotateCcw size={13} color={colors.primaryInk} /><Text style={styles.roleText}>Địa chỉ trả hàng</Text></View>}
      </View>}
    </View>
    {branch.isMain && !small && <View pointerEvents="none" aria-hidden={true} style={styles.watermark}><Store size={108} color="#FADBDD" fill="#FCE9EA" strokeWidth={1} /></View>}
    {!readOnly && <View style={[styles.actions, small && styles.mobileActions]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Sửa địa chỉ ${branch.name}`} disabled={disabled || !branch.isActive} onPress={onEdit} style={({ pressed }) => [styles.action, pressed && styles.pressed, (disabled || !branch.isActive) && styles.inactive]}><Pencil size={20} color="#666B7C" /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Xóa ${branch.name} (chưa hỗ trợ)`} accessibilityHint="Hệ thống chưa hỗ trợ xóa chi nhánh" accessibilityState={{ disabled: true }} disabled style={[styles.action, styles.unavailable]}><Trash2 size={20} color="#ED1426" /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Thao tác khác cho ${branch.name}`} accessibilityState={{ expanded, disabled: disabled || !branch.isActive }} disabled={disabled || !branch.isActive} onPress={onMore} style={({ pressed }) => [styles.action, expanded && styles.actionOpen, pressed && styles.pressed, (disabled || !branch.isActive) && styles.inactive]}><MoreHorizontal size={22} color="#666B7C" /></Pressable>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  card: { position: 'relative', flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderColor: '#E4E5EC', borderRadius: 12, backgroundColor: colors.surface, minHeight: 96, padding: 12, marginTop: 12, overflow: 'hidden' },
  main: { borderColor: '#FFB2BA', backgroundColor: '#FFF7F7' },
  storeIcon: { width: 52, height: 52, borderRadius: 14, backgroundColor: '#F1F1F5', alignItems: 'center', justifyContent: 'center' },
  mainIcon: { backgroundColor: '#FDE7E9' },
  content: { flex: 1, minWidth: 0, gap: 4, zIndex: 1 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 2 },
  name: { color: '#11121B', fontSize: 14, lineHeight: 20, fontWeight: '700', flexShrink: 1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 20, backgroundColor: '#FFDFE2' },
  badgeText: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: '#DE1425' },
  detail: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  detailIcon: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFF0F1', alignItems: 'center', justifyContent: 'center' },
  detailText: { flex: 1, color: '#252632', fontSize: 12, lineHeight: 21 },
  status: { fontSize: 12, color: colors.muted },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: colors.primarySoft },
  roleText: { fontSize: 11, lineHeight: 16, fontWeight: '600', color: colors.primaryInk },
  watermark: { position: 'absolute', right: 190, bottom: -30, opacity: .55 },
  actions: { flexDirection: 'row', gap: 8, zIndex: 1 },
  action: { width: 44, height: 44, borderRadius: 11, borderWidth: 1, borderColor: '#E2E4ED', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  actionOpen: { borderColor: '#FFB2BA', backgroundColor: '#FFF0F1' },
  pressed: { opacity: .65 }, inactive: { opacity: .55 }, unavailable: { opacity: .65 },
  mobile: { gap: 12, padding: 12, alignItems: 'flex-start', flexWrap: 'wrap' },
  mobileIcon: { width: 46, height: 46, borderRadius: 13 },
  mobileActions: { width: '100%', justifyContent: 'flex-end', paddingTop: 2 },
});
