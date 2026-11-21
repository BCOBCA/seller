import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Check, Crown, MapPin, Pencil, RotateCcw, Truck } from 'lucide-react-native';
import { Button } from '../ui';
import { StorePanel } from './StoreProfileSummary';
import { StoreBranchDialog } from './StoreBranchDialog';
import { StoreBranchCard } from './StoreBranchCard';
import { WarehouseAddressPanel } from './WarehouseAddressPanel';
import type { StoreBranch } from '../../features/store-profile';
import type { StoreProfileState } from '../../features/use-store-profile';
import { colors, ui } from '../../theme';

type Props = { state: StoreProfileState; onEditingChange: (value: boolean) => void; kind?: 'pickup' | 'return' };
export function StoreBranchesPanel({ kind, ...props }: Props) {
  return kind ? <WarehouseAddressPanel key={kind} kind={kind} {...props} /> : <StoreBranchList {...props} />;
}

function StoreBranchList({ state, onEditingChange }: Omit<Props, 'kind'>) {
  const [dialog, setDialog] = useState<{ branch: StoreBranch | null } | null>(null);
  const [error, setError] = useState('');
  const [selecting, setSelecting] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const mobile = useWindowDimensions().width < 600;
  useEffect(() => { onEditingChange(!!dialog || selecting); return () => onEditingChange(false); }, [dialog, selecting, onEditingChange]);
  if (!state.profile) return null;
  const disabled = state.blocked || state.editing;
  const choose = async (id: string, role: 'main' | 'pickup' | 'return') => {
    setMenuId(null);
    setError(''); setSelecting(true);
    try { await (role === 'main' ? state.selectMain(id) : role === 'return' ? state.selectReturn(id) : state.selectPickup(id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể cập nhật vai trò địa chỉ.'); }
    finally { setSelecting(false); }
  };
  const branches = state.profile.branches;
  return <StorePanel title="Địa chỉ chi nhánh" Icon={MapPin} action={<Pressable accessibilityRole="button" accessibilityLabel="Thêm địa chỉ chi nhánh" disabled={disabled} onPress={() => setDialog({ branch: null })} style={styles.iconButton}><Pencil size={18} color={colors.primaryInk} /></Pressable>}>
    {!branches.length ? <View style={styles.empty}><MapPin size={32} color={colors.muted} /><Text style={ui.label}>Chưa có địa chỉ chi nhánh</Text><Text style={ui.small}>Chọn biểu tượng bút để thêm địa chỉ chi nhánh.</Text></View> : <>
      <Text style={ui.small}>Chọn vai trò ngay khi thêm địa chỉ, hoặc mở menu ba chấm để đặt chi nhánh chính, địa chỉ lấy hàng hay trả hàng.</Text>
      {branches.map((branch, index) => <View key={branch.id} style={[styles.branch, menuId === branch.id && styles.branchMenuOpen]}>
        <StoreBranchCard branch={branch} disabled={disabled || selecting} onEdit={() => { setMenuId(null); setDialog({ branch }); }} expanded={menuId === branch.id} onMore={() => setMenuId(current => current === branch.id ? null : branch.id)} />
        {menuId === branch.id && <View style={[styles.menu, mobile && styles.mobileMenu, index === branches.length - 1 && styles.menuAbove, mobile && index === branches.length - 1 && styles.mobileMenuAbove]}>
          {([
            { role: 'main', label: 'Đặt làm chi nhánh chính', active: branch.isMain, Icon: Crown },
            { role: 'pickup', label: 'Đặt làm địa chỉ lấy hàng', active: !!branch.isPickup, Icon: Truck },
            { role: 'return', label: 'Đặt làm địa chỉ trả hàng', active: !!branch.isReturn, Icon: RotateCcw },
          ] as const).map(item => <Pressable key={item.role} accessibilityRole="button" accessibilityLabel={`${item.label}: ${branch.name}${item.active ? ', đang dùng' : ''}`} accessibilityState={{ disabled: disabled || selecting || item.active }} disabled={disabled || selecting || item.active} onPress={() => void choose(branch.id, item.role)} style={({ pressed }) => [styles.menuItem, item.active && styles.activeItem, pressed && styles.pressed]}><item.Icon size={17} color={item.active ? colors.primaryInk : colors.muted} /><Text style={[styles.menuText, item.active && styles.activeText]}>{item.label}</Text>{item.active && <Check size={16} color={colors.primaryInk} />}</Pressable>)}
        </View>}
      </View>)}
    </>}
    {!!error && <View style={styles.error}><Text accessibilityRole="alert" style={ui.error}>{error}</Text>{error.includes('tải lại') && <Button title="Tải lại chi nhánh" secondary disabled={disabled} onPress={() => { setError(''); state.reload(); }} />}</View>}
    {dialog && <StoreBranchDialog branch={dialog.branch} busy={state.blocked} close={() => setDialog(null)} reload={state.reload} save={input => state.saveBranch(dialog.branch?.id ?? null, input)} />}
  </StorePanel>;
}

const styles = StyleSheet.create({
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, empty: { alignItems: 'center', padding: 32, gap: 16 },
  branch: { position: 'relative' }, branchMenuOpen: { zIndex: 10 },
  menu: { position: 'absolute', top: '50%', right: 13, zIndex: 1, elevation: 8, width: 280, maxWidth: '100%', boxShadow: '0 8px 24px rgba(35,39,65,.12)', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 4, marginTop: 32, gap: 2 },
  menuAbove: { top: 'auto', bottom: '50%', marginTop: 0, marginBottom: 20 },
  mobileMenu: { top: '100%', marginTop: -9 },
  mobileMenuAbove: { top: 'auto', bottom: 61, marginBottom: 0 },
  menuItem: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: 7 }, menuText: { flex: 1, fontSize: 12, color: colors.text, lineHeight: 18 }, activeItem: { backgroundColor: colors.primarySoft }, activeText: { color: colors.primaryInk, fontWeight: '600' }, pressed: { opacity: .65 }, error: { gap: 12, marginTop: 12 },
});
