import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Building2, CheckCircle2, ChevronRight, CircleAlert, Copy, FileText, Globe, Info, Layers, Link, Mail, MapPin, MessageCircle, Pencil, Phone, ShieldCheck, Store, Tag } from 'lucide-react-native';
import type { StoreProfile } from '../../features/store-profile';
import { colors, dateTime, sectionHeading } from '../../theme';
import { StoreVerificationPage } from './StoreVerificationPage';

export type StoreTab = 'general' | 'branches' | 'settings' | 'verification';
const tabs = [
  { id: 'general', label: 'Thông tin chung', Icon: Info },
  { id: 'branches', label: 'Địa chỉ chi nhánh', Icon: MapPin },
  { id: 'verification', label: 'Xác minh cửa hàng', Icon: ShieldCheck },
] as const;
export const visibilityItems = [
  { key: 'showPhone', label: 'Hiển thị số điện thoại', Icon: Phone },
  { key: 'showEmail', label: 'Hiển thị email', Icon: Mail },
  { key: 'showBranches', label: 'Hiển thị chi nhánh', Icon: Store },
  { key: 'allowMessages', label: 'Cho phép nhận tin nhắn', Icon: MessageCircle },
] as const;

export function StoreProfileTabs({ value, onChange, disabled }: { value: StoreTab; onChange: (tab: StoreTab) => void; disabled: boolean }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Quản lý cửa hàng">{tabs.map(({ id, label, Icon }) => <Pressable key={id} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: value === id, disabled }} disabled={disabled} onPress={() => onChange(id)} style={({ pressed }) => [styles.tab, value === id && styles.activeTab, pressed && styles.pressed]}><Icon size={17} color={value === id ? '#E11323' : '#5E6575'} /><Text style={[styles.tabLabel, value === id && styles.activeLabel]}>{label}</Text></Pressable>)}</ScrollView>;
}

export function StoreInfoRow({ label, value, Icon = Info }: { label: string; value?: string | null; Icon?: typeof Info }) {
  const small = useWindowDimensions().width < 600;
  return <View style={styles.infoRow}><Icon size={16} color="#EE2635" strokeWidth={1.8} /><Text style={[styles.rowLabel, small && { width: 85 }]}>{label}</Text><Text selectable style={[styles.rowValue, !value && styles.empty]}>{value || 'Chưa cập nhật'}</Text></View>;
}

export function StorePanel({ title, Icon, children, action }: { title: string; Icon: typeof Info; children: React.ReactNode; action?: React.ReactNode }) {
  return <View style={styles.panel}><View style={styles.panelHeading}><Icon size={17} color="#E71E2F" /><Text {...sectionHeading} style={[styles.panelTitle, { flex: 1 }]}>{title}</Text>{action}</View>{children}</View>;
}

export function StoreVerificationPanel({ profile, compact = false, onOpen, onSubmit, blocked, onReload }: { profile: StoreProfile; compact?: boolean; onOpen?: () => void; onSubmit?: (form: FormData) => Promise<boolean>; blocked?: boolean; onReload?: () => void }) {
  if (!compact) return <StoreVerificationPage key={profile.id} profile={profile} onSubmit={onSubmit} blocked={blocked} onReload={onReload} />;
  return <StorePanel title={compact ? 'Trạng thái xác minh' : 'Xác minh cửa hàng'} Icon={ShieldCheck}>
    <Pressable accessibilityRole={compact ? 'button' : undefined} accessibilityLabel={compact ? 'Xem hồ sơ xác minh cửa hàng' : undefined} disabled={!compact} onPress={onOpen} style={({ pressed }) => [styles.verification, !profile.isVerified && styles.pendingVerification, pressed && styles.pressed]}>{profile.isVerified ? <CheckCircle2 size={21} color="#269840" /> : <CircleAlert size={21} color="#98711F" />}<View style={styles.verificationText}><Text style={styles.verifyTitle}>{profile.isVerified ? 'Đã xác minh' : 'Chưa xác minh'}</Text><Text style={[styles.verifyHint, !profile.isVerified && styles.pendingHint]}>{profile.isVerified ? 'Cửa hàng đã được xác minh thông tin và giấy tờ.' : 'Hoàn thiện hồ sơ để được xét duyệt cửa hàng.'}</Text></View>{compact && <ChevronRight size={17} color={profile.isVerified ? '#269840' : '#98711F'} />}</Pressable>
  </StorePanel>;
}

export function StoreSystemPanel({ profile, notify }: { profile: StoreProfile; notify: (message: string) => void }) {
  const copy = async () => { try { if (Platform.OS === 'web' && globalThis.navigator?.clipboard) { await globalThis.navigator.clipboard.writeText(profile.id); notify('Đã sao chép mã cửa hàng.'); } else notify('Bạn có thể chọn mã cửa hàng để sao chép.'); } catch { notify('Bạn có thể chọn mã cửa hàng để sao chép.'); } };
  return <StorePanel title="Thông tin hệ thống" Icon={Layers}><View style={styles.systemRow}><Text style={styles.systemLabel}>Mã cửa hàng</Text><Text selectable numberOfLines={1} ellipsizeMode="middle" style={styles.systemValue}>{profile.id}</Text><Pressable accessibilityRole="button" accessibilityLabel="Sao chép mã cửa hàng" onPress={() => void copy()} style={styles.copy}><Copy size={14} color={colors.muted} /></Pressable></View><View style={styles.systemRow}><Text style={styles.systemLabel}>Cập nhật lần cuối</Text><Text style={styles.systemValue}>{dateTime(profile.updatedAt)}</Text></View></StorePanel>;
}

export function StoreGeneralSummary({ profile, onTabChange, notify, onEdit, editDisabled }: { profile: StoreProfile; onTabChange: (tab: StoreTab) => void; notify: (message: string) => void; onEdit: () => void; editDisabled: boolean }) {
  const columns = useWindowDimensions().width >= 760;
  return <View style={[styles.columns, !columns && styles.stacked]}>
    <View style={styles.main}><StorePanel title="Thông tin cửa hàng" Icon={Store} action={<Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa thông tin cửa hàng" accessibilityState={{ disabled: editDisabled }} disabled={editDisabled} hitSlop={4} onPress={onEdit} style={({ pressed }) => [styles.editButton, (pressed || editDisabled) && styles.pressed]}><Pencil size={18} color={colors.primaryInk} /></Pressable>}><StoreInfoRow label="Tên cửa hàng" value={profile.name} Icon={Store} /><StoreInfoRow label="Giới thiệu" value={profile.description} Icon={FileText} /><StoreInfoRow label="Email liên hệ" value={profile.email} Icon={Mail} /><StoreInfoRow label="Số điện thoại" value={profile.phone} Icon={Phone} /><StoreInfoRow label="Website" value={profile.website} Icon={Link} /><StoreInfoRow label="Ngành hàng" value={profile.categories.map(category => category.name).join(', ')} Icon={Tag} /><StoreInfoRow label="Phạm vi hoạt động" value={profile.provinces} Icon={Layers} /></StorePanel></View>
    <View style={styles.aside}><StoreVerificationPanel profile={profile} compact onOpen={() => onTabChange('verification')} /><StoreSystemPanel profile={profile} notify={notify} /></View>
  </View>;
}

export function StoreBranchSummary({ profile }: { profile: StoreProfile }) {
  return <StorePanel title="Địa chỉ chi nhánh" Icon={MapPin}>{profile.branches.length ? profile.branches.map(branch => <View key={branch.id} style={styles.branch}><View style={styles.branchTitle}><Building2 size={18} color={colors.primaryInk} /><Text style={styles.verifyTitle}>{branch.name}{branch.isMain ? ' · Chi nhánh chính' : ''}</Text></View><Text style={styles.rowValue}>{branch.address || 'Chưa cập nhật địa chỉ'}</Text><Text style={styles.help}>{branch.phone || 'Chưa có số điện thoại'} · {branch.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}</Text></View>) : <View style={styles.emptyBranch}><MapPin size={32} color={colors.muted} /><Text style={styles.verifyTitle}>Chưa có địa chỉ chi nhánh</Text><Text style={styles.help}>Chọn Chỉnh sửa hồ sơ để thêm địa chỉ chính.</Text></View>}</StorePanel>;
}

export function StorePublicPreview({ profile }: { profile: StoreProfile }) {
  return <><Text style={styles.previewName}>{profile.name}</Text><Text style={styles.help}>Xem trước thông tin hiển thị với khách hàng</Text><StoreInfoRow label="Giới thiệu" value={profile.description} Icon={FileText} /><StoreInfoRow label="Ngành hàng" value={profile.categories.map(category => category.name).join(', ')} Icon={Tag} /><StoreInfoRow label="Phạm vi" value={profile.provinces} Icon={Globe} />{profile.settings.showPhone && <StoreInfoRow label="Điện thoại" value={profile.phone} Icon={Phone} />}{profile.settings.showEmail && <StoreInfoRow label="Email" value={profile.email} Icon={Mail} />}{!!profile.website && <StoreInfoRow label="Website" value={profile.website} Icon={Link} />}{profile.settings.showBranches && profile.branches.filter(branch => branch.isActive).map(branch => <StoreInfoRow key={branch.id} label={branch.name} value={branch.address} Icon={MapPin} />)}</>;
}

const styles = StyleSheet.create({
  editButton: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: '#FFF1F2' },
  tabs: { flexGrow: 1, gap: 8, borderBottomWidth: 1, borderBottomColor: '#E6E8F0' }, tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 52, paddingHorizontal: 22, borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: '#F12635' }, tabLabel: { fontSize: 13, color: '#5E6575', fontWeight: '500' }, activeLabel: { color: '#DF1120', fontWeight: '700' },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 }, stacked: { flexDirection: 'column', alignItems: 'stretch' }, main: { flex: 1.35, minWidth: 0 }, aside: { flex: 1, minWidth: 0, gap: 12 },
  panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#E3E6EE', borderRadius: 12, padding: 18, boxShadow: '0 3px 10px rgba(35,39,65,.035)' }, panelHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 }, panelTitle: { fontSize: 14, lineHeight: 21, fontWeight: '700', color: '#20232D' },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#EEF0F5' }, rowLabel: { width: 115, fontSize: 12, lineHeight: 19, color: '#303542', fontWeight: '600', flexShrink: 1 }, rowValue: { flex: 1, minWidth: 0, fontSize: 12, lineHeight: 20, color: '#3D4351' }, empty: { color: '#747C8B' },
  verification: { flexDirection: 'row', gap: 10, alignItems: 'center', borderRadius: 8, padding: 12, backgroundColor: '#EAF7EC', borderWidth: 1, borderColor: '#DFF0E2' }, pendingVerification: { backgroundColor: '#FFF8E9', borderColor: '#F7ECD1' }, verificationText: { flex: 1, gap: 3 }, verifyTitle: { color: '#27332C', fontSize: 13, lineHeight: 19, fontWeight: '600' }, verifyHint: { color: '#508359', fontSize: 11, lineHeight: 16 }, pendingHint: { color: '#806D43' }, rejection: { color: '#B92F35', fontSize: 12, lineHeight: 18, marginTop: 12 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 33 }, settingLabel: { flex: 1, fontSize: 12, lineHeight: 18, color: '#404653' }, settingBadge: { minWidth: 42, paddingVertical: 3, paddingHorizontal: 10, backgroundColor: '#EDEEF3', borderRadius: 14, alignItems: 'center' }, settingValue: { color: '#687082', fontSize: 10, fontWeight: '600' }, enabledBadge: { backgroundColor: '#DBF3DE' }, enabledValue: { color: '#26723B' },
  systemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 31 }, systemLabel: { width: 105, fontSize: 11, color: '#505767', fontWeight: '600' }, systemValue: { flex: 1, minWidth: 0, color: '#5F6777', fontSize: 11, lineHeight: 17 }, copy: { minWidth: 30, minHeight: 30, alignItems: 'center', justifyContent: 'center' }, help: { fontSize: 12, lineHeight: 19, color: colors.muted, marginTop: 9 },
  branch: { gap: 9, paddingVertical: 15, borderTopWidth: 1, borderTopColor: '#EEF0F5' }, branchTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 }, emptyBranch: { minHeight: 160, justifyContent: 'center', alignItems: 'center', gap: 8 }, previewName: { fontSize: 23, fontWeight: '700', color: colors.text, lineHeight: 30 }, pressed: { opacity: .7 },
});
