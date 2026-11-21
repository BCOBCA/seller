import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, MapPin, Pencil, Plus, X } from 'lucide-react-native';
import { Button } from '../ui';
import { StorePanel } from './StoreProfileSummary';
import { StoreBranchCard } from './StoreBranchCard';
import { StoreBranchDialog } from './StoreBranchDialog';
import type { StoreProfileState } from '../../features/use-store-profile';
import { colors, ui } from '../../theme';

export function WarehouseAddressPanel({ state, kind, onEditingChange }: {
  state: StoreProfileState; kind: 'pickup' | 'return'; onEditingChange: (value: boolean) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { onEditingChange(open || saving || creating); return () => onEditingChange(false); }, [open, saving, creating, onEditingChange]);
  const branches = state.profile?.branches.filter(branch => branch.isActive) ?? [];
  const selected = branches.find(branch => kind === 'return' ? branch.isReturn : branch.isPickup);
  const label = kind === 'return' ? 'địa chỉ trả hàng' : 'địa chỉ lấy hàng';
  const title = kind === 'return' ? 'Địa chỉ trả hàng' : 'Địa chỉ lấy hàng';
  const disabled = state.blocked || state.editing || saving;
  const close = () => { if (!sending.current) setOpen(false); };
  const showPicker = () => { setBranchId(selected?.id ?? ''); setError(''); setOpen(true); };
  const addAddress = () => { if (!sending.current) { setOpen(false); setCreating(true); } };
  const save = async () => {
    if (disabled || sending.current || !branches.some(branch => branch.id === branchId)) return;
    if (branchId === selected?.id && kind === 'return') { setOpen(false); return; }
    sending.current = true; setSaving(true); setError('');
    try {
      const saved = await (kind === 'return' ? state.selectReturn(branchId) : state.selectPickup(branchId));
      if (mounted.current) {
        if (saved) setOpen(false);
        else setError('Chưa thể lưu địa chỉ. Vui lòng thử lại.');
      }
    } catch (reason) {
      if (mounted.current) setError(reason instanceof Error ? reason.message : 'Không thể lưu địa chỉ. Vui lòng thử lại.');
    } finally { sending.current = false; if (mounted.current) setSaving(false); }
  };
  if (!state.profile) return null;
  return <StorePanel title={title} Icon={MapPin} action={selected ? <Pressable accessibilityRole="button" accessibilityLabel={`Thay đổi ${label}`} disabled={disabled} onPress={showPicker} style={styles.iconButton}><Pencil size={18} color={colors.primaryInk} /></Pressable> : undefined}>
    {selected ? <><Text style={ui.small}>{kind === 'return' ? 'Hàng trả về được gửi đến địa chỉ đã chọn.' : 'Đơn hàng được giao từ địa chỉ đã chọn.'}</Text><StoreBranchCard branch={selected} readOnly /></>
      : <View style={styles.empty}><MapPin size={36} color={colors.muted} /><Text style={ui.label}>Chưa chọn {label}</Text><Text style={[ui.small, styles.centered]}>Chọn một địa chỉ của cửa hàng để {kind === 'return' ? 'nhận hàng trả về' : 'lấy hàng'}.</Text><Button title={`Thêm ${label}`} icon={<Plus size={17} color={colors.surface} />} disabled={disabled} onPress={showPicker} /></View>}
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}>
        <View style={styles.header}><Text accessibilityRole="header" style={[ui.title, styles.flex]}>Chọn {label}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng chọn địa chỉ kho" disabled={saving} onPress={close} style={styles.iconButton}><X size={20} color={colors.muted} /></Pressable></View>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
          {branches.length ? <><Text style={ui.small}>Chọn địa chỉ có sẵn của cửa hàng.</Text><View accessibilityRole="radiogroup" accessibilityLabel={`Chọn ${label}`} style={styles.options}>
            {branches.map(branch => <Pressable key={branch.id} accessibilityRole="radio" accessibilityLabel={`${branch.name}, ${branch.address}`} aria-checked={branchId === branch.id} accessibilityState={{ checked: branchId === branch.id, disabled }} disabled={disabled} onPress={() => { setBranchId(branch.id); setError(''); }} style={[styles.option, branchId === branch.id && styles.chosen]}>
              <View style={[styles.radio, branchId === branch.id && styles.radioChosen]}>{branchId === branch.id && <Check size={13} color={colors.surface} />}</View>
              <View style={styles.optionContent}><Text style={ui.label}>{branch.name}</Text><Text style={ui.small}>{[branch.address, branch.wardName, branch.provinceName].filter(Boolean).join(', ')}</Text>{!!branch.phone && <Text style={ui.small}>{branch.phone}</Text>}</View>
            </Pressable>)}
          </View></> : <View style={styles.empty}><MapPin size={36} color={colors.muted} /><Text style={ui.label}>Chưa có địa chỉ nào</Text><Text style={[ui.small, styles.centered]}>Thêm địa chỉ mới để dùng ngay làm {kind === 'return' ? 'nơi nhận hàng trả về' : 'kho lấy hàng'}.</Text></View>}
          {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
          {error.includes('tải lại') && <Button title="Tải lại địa chỉ" secondary disabled={saving} onPress={() => { setOpen(false); state.reload(); }} />}
        </ScrollView>
        <View style={styles.footer}><View style={styles.footerAction}><Button title="Thêm địa chỉ" secondary={!!branches.length} icon={<Plus size={16} color={branches.length ? colors.primaryInk : colors.surface} />} disabled={disabled} onPress={addAddress} /></View>
          {!!branches.length && <View style={styles.footerAction}><Button title={saving ? 'Đang lưu…' : 'Xác nhận'} disabled={disabled || !branches.some(branch => branch.id === branchId)} onPress={() => void save()} /></View>}
        </View>
      </View></View>
    </Modal>
    {creating && <StoreBranchDialog branch={null} purpose={kind} busy={state.blocked} close={() => setCreating(false)} reload={state.reload} save={input => state.saveBranch(null, input)} />}
  </StorePanel>;
}

const styles = StyleSheet.create({
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, flex: { flex: 1 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 24, paddingHorizontal: 12 }, centered: { textAlign: 'center' },
  scrim: { flex: 1, backgroundColor: '#10182866', alignItems: 'center', justifyContent: 'center', padding: 16 },
  dialog: { width: '100%', maxWidth: 640, maxHeight: '90%', backgroundColor: colors.surface, borderRadius: 12, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderColor: colors.border },
  body: { padding: 16, gap: 16 }, options: { gap: 10 },
  option: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 8, minHeight: 64 },
  chosen: { borderColor: colors.primary, backgroundColor: colors.primarySoft }, optionContent: { flex: 1, minWidth: 0, gap: 6 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioChosen: { borderColor: colors.primary, backgroundColor: colors.primary },
  footer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 16, borderTopWidth: 1, borderColor: colors.border }, footerAction: { flex: 1, minWidth: 120 },
});
