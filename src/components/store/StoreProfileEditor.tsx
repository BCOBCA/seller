import React, { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Save, X } from 'lucide-react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card } from '../ui';
import { StoreImageField } from './StoreImageField';
import { StoreProfileHeader } from './StoreProfileHeader';
import { StoreProfileForm } from './StoreProfileForm';
import { StoreBranchesPanel } from './StoreBranchesPanel';
import { StoreGeneralSummary, StoreProfileTabs, StoreVerificationPanel } from './StoreProfileSummary';
import type { StoreTab } from './StoreProfileSummary';
import { useStoreProfile } from '../../features/use-store-profile';
import { colors, ui } from '../../theme';

export function StoreProfileEditor({ storeId, onEditingChange, settingsOnly = false, branchesOnly = false, warehouseKind = 'pickup' }: { storeId: string; onEditingChange: (editing: boolean) => void; settingsOnly?: boolean; branchesOnly?: boolean; warehouseKind?: 'pickup' | 'return' }) {
  const state = useStoreProfile(storeId, onEditingChange);
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string | string[] }>();
  const section = Array.isArray(params.section) ? params.section[0] : params.section;
  const tab: StoreTab = settingsOnly ? 'settings' : branchesOnly ? 'branches' : section === 'branches' || section === 'verification' ? section : 'general';
  const setTab = (value: StoreTab) => router.setParams({ section: value });
  const [imageTarget, setImageTarget] = useState<'logoUrl' | 'coverUrl' | null>(null);
  const [imageValue, setImageValue] = useState('');
  const [imageError, setImageError] = useState('');
  const { profile, draft, loading, editing, blocked, busy, error, notice, errorSummary } = state;
  const onSave = async () => { const invalidTab = await state.save(); if (invalidTab) setTab(invalidTab); };
  const saveImage = async () => {
    if (!imageTarget || blocked) return;
    setImageError('');
    if (imageValue.trim() === profile?.[imageTarget]) { setImageTarget(null); return; }
    try { if (await state.saveImage(imageTarget, imageValue)) setImageTarget(null); }
    catch (reason) { setImageError(reason instanceof Error ? reason.message : 'Không thể lưu ảnh. Vui lòng thử lại.'); }
  };
  const actions = <View style={styles.actions}><Text style={styles.editHint}>{state.dirty ? 'Có thay đổi chưa lưu.' : settingsOnly ? 'Đang chỉnh sửa cài đặt.' : 'Đang chỉnh sửa hồ sơ cửa hàng.'}</Text><View style={styles.actionButtons}><View style={styles.action}><Button title={busy ? 'Đang lưu…' : blocked ? 'Đang tải ảnh…' : 'Lưu thay đổi'} icon={<Save size={16} color={colors.surface} />} disabled={blocked || !state.dirty} onPress={() => void onSave()} /></View><View style={styles.action}><Button title="Hủy chỉnh sửa" secondary disabled={blocked} onPress={state.cancel} /></View></View></View>;
  if (!settingsOnly && !branchesOnly && section === 'settings') return <Redirect href="/settings" />;
  if (loading) return <Card><ActivityIndicator color={colors.primary} /><Text style={ui.body}>Đang tải hồ sơ cửa hàng…</Text></Card>;
  if (!profile || !draft) return <Card><Text accessibilityRole="alert" style={ui.error}>{error}</Text><Button title="Thử tải lại" onPress={state.reload} /></Card>;
  return <>
    {!settingsOnly && !branchesOnly && <StoreProfileHeader profile={profile} blocked={blocked} onImage={kind => { setImageValue(profile[kind]); setImageError(''); setImageTarget(kind); }} />}
    {!!error && <Card><Text ref={errorSummary} {...(Platform.OS === 'web' ? { tabIndex: -1 } : {})} accessibilityRole="alert" style={ui.error}>{error}</Text>{error.includes('tải lại') && <Button title="Hủy chỉnh sửa và tải lại" secondary disabled={blocked} onPress={() => { state.cancel(); state.reload(); }} />}</Card>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={styles.success}>{settingsOnly && notice === 'Đã lưu thông tin cửa hàng.' ? 'Đã lưu cài đặt.' : notice}</Text>}
    {!settingsOnly && !branchesOnly && <StoreProfileTabs value={tab} onChange={setTab} disabled={blocked || editing} />}
    {tab === 'general' && !editing ? <StoreGeneralSummary profile={profile} onTabChange={setTab} notify={state.notify} onEdit={state.edit} editDisabled={blocked} /> : tab === 'branches' ? <StoreBranchesPanel key={branchesOnly ? warehouseKind : 'branches'} state={state} onEditingChange={onEditingChange} kind={branchesOnly ? warehouseKind : undefined} /> : tab === 'verification' ? <StoreVerificationPanel profile={profile} onSubmit={state.submitVerification} blocked={blocked} onReload={state.reload} /> : <StoreProfileForm state={state} tab={tab} />}
    {!settingsOnly && !branchesOnly && editing && actions}
    <Modal visible={imageTarget !== null} transparent animationType="fade" onRequestClose={() => { if (!blocked) setImageTarget(null); }}><View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}><View style={styles.dialogHead}><Text style={ui.title}>{imageTarget === 'logoUrl' ? 'Thay đổi logo cửa hàng' : 'Thay đổi ảnh bìa'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng thay đổi hình ảnh" disabled={blocked} onPress={() => setImageTarget(null)} style={styles.close}><X size={20} color={colors.muted} /></Pressable></View><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.dialogContent}>{imageTarget && <StoreImageField label={imageTarget === 'logoUrl' ? 'Logo' : 'Ảnh bìa'} value={imageValue} onChange={value => { setImageValue(value); setImageError(''); }} onBusyChange={value => state.setUploadBusy(imageTarget, value)} editable={!busy} error={imageError} cover={imageTarget === 'coverUrl'} />}<Text style={ui.small}>Bấm Xong để lưu ảnh cho cửa hàng.</Text><Button title={busy ? 'Đang lưu ảnh…' : 'Xong'} disabled={blocked} onPress={() => void saveImage()} /></ScrollView></View></View></Modal>
  </>;
}

const styles = StyleSheet.create({
  actions: { gap: 10, backgroundColor: colors.surface, padding: 16, borderRadius: 10, borderWidth: 1, borderColor: colors.border }, editHint: { color: colors.muted, fontSize: 12, lineHeight: 18 }, actionButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, action: { minWidth: 140, flex: 1 }, success: { color: colors.green, backgroundColor: colors.greenSoft, borderRadius: 8, padding: 12, fontSize: 13 },
  scrim: { flex: 1, backgroundColor: 'rgba(22,25,39,.4)', alignItems: 'center', justifyContent: 'center', padding: 20 }, dialog: { backgroundColor: colors.surface, width: '100%', maxWidth: 560, maxHeight: '88%', borderRadius: 16, padding: 20 }, dialogHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }, close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, dialogContent: { gap: 16 },
});
