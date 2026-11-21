import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { Button, Field } from '../ui';
import { StoreChoicePicker } from './StoreChoicePicker';
import type { StoreBranch, StoreBranchInput } from '../../features/store-profile';
import { branchProvinces, branchWards } from '../../services/branch-locations';
import type { BranchLocation } from '../../services/branch-locations';
import { normalizeBranchInput, validateBranchInput } from '../../features/store-branch-input';
import { colors, ui } from '../../theme';

export function StoreBranchDialog({ branch, busy, close, save, reload, purpose }: {
  branch: StoreBranch | null; busy: boolean; close: () => void; save: (input: StoreBranchInput) => Promise<boolean>; reload: () => void; purpose?: 'pickup' | 'return';
}) {
  const [draft, setDraft] = useState<StoreBranchInput>(() => ({ name: branch?.name ?? '', phone: branch?.phone ?? '', address: branch?.address ?? '', provinceCode: branch?.provinceCode ? branch.provinceCode.padStart(2, '0') : '', wardCode: branch?.wardCode ? branch.wardCode.padStart(5, '0') : '', setAsPickup: !!branch?.isPickup || purpose === 'pickup', setAsReturn: !!branch?.isReturn || purpose === 'return' }));
  const sending = useRef(false);
  const [provinces, setProvinces] = useState<BranchLocation[]>([]);
  const [wards, setWards] = useState<BranchLocation[]>([]);
  const [provinceLoading, setProvinceLoading] = useState(true);
  const [wardLoading, setWardLoading] = useState(!!branch?.provinceCode);
  const [provinceError, setProvinceError] = useState('');
  const [wardError, setWardError] = useState('');
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void branchProvinces().then(value => { if (active) setProvinces(value); })
      .catch(() => { if (active) setProvinceError('Không tải được tỉnh/thành. Vui lòng thử lại.'); })
      .finally(() => { if (active) setProvinceLoading(false); });
    return () => { active = false; };
  }, [retry]);
  useEffect(() => {
    let active = true;
    if (!draft.provinceCode) return;
    void branchWards(draft.provinceCode).then(value => { if (active) setWards(value); })
      .catch(() => { if (active) setWardError('Không tải được phường/xã. Vui lòng thử lại.'); })
      .finally(() => { if (active) setWardLoading(false); });
    return () => { active = false; };
  }, [draft.provinceCode, retry]);
  const field = (key: 'name' | 'phone' | 'address' | 'provinceCode' | 'wardCode', value: string) => { setDraft(current => ({ ...current, [key]: value })); setError(''); };
  const submit = async () => {
    if (busy || sending.current || provinceLoading || wardLoading || provinceError || wardError) return;
    const input = normalizeBranchInput(draft);
    const invalid = validateBranchInput(input, provinces, wards);
    if (Object.keys(invalid).length) { setError(Object.values(invalid)[0]); return; }
    sending.current = true;
    setError('');
    try { if (await save(input)) close(); else setError('Chưa thể lưu địa chỉ. Vui lòng thử lại.'); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể lưu địa chỉ. Vui lòng thử lại.'); }
    finally { sending.current = false; }
  };
  return <Modal visible transparent animationType="fade" onRequestClose={() => { if (!busy) close(); }}>
    <View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}>
      <View style={styles.heading}><Text accessibilityRole="header" style={ui.title}>{branch ? 'Sửa địa chỉ chi nhánh' : 'Thêm địa chỉ chi nhánh'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng địa chỉ chi nhánh" disabled={busy} onPress={close} style={styles.close}><X size={20} color={colors.muted} /></Pressable></View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
        <Text style={ui.small}>Các thông tin có dấu * là bắt buộc. Nhập thông tin người có thể bàn giao hoặc nhận lại hàng tại địa chỉ này.</Text>
        <Field label="Tên chi nhánh / người liên hệ *" value={draft.name} editable={!busy} maxLength={200} onChangeText={value => field('name', value)} />
        <Field label="Số điện thoại liên hệ *" hint="Số Việt Nam bắt đầu bằng 0 hoặc +84, ví dụ 0901234567." value={draft.phone} editable={!busy} keyboardType="phone-pad" maxLength={24} onChangeText={value => field('phone', value)} />
        <StoreChoicePicker single label={provinceLoading ? 'Đang tải tỉnh/thành' : 'Tỉnh/thành phố'} selected={[draft.provinceCode]} options={provinces} editable={!busy && !provinceLoading && !provinceError} onChange={ids => { if (ids[0] === draft.provinceCode) return; setDraft(current => ({ ...current, provinceCode: ids[0], wardCode: '' })); setWards([]); setWardError(''); setWardLoading(true); setError(''); }} />
        <StoreChoicePicker single label={wardLoading ? 'Đang tải phường/xã' : 'Phường/xã'} selected={[draft.wardCode]} options={wards} editable={!busy && !wardLoading && !!draft.provinceCode && !wardError} onChange={ids => field('wardCode', ids[0])} />
        <Text style={ui.small}>Chọn tỉnh/thành và phường/xã theo địa chỉ hành chính mới, không cần quận/huyện.</Text>
        {!!(provinceError || wardError) && <View style={styles.fields}><Text accessibilityRole="alert" style={ui.error}>{provinceError || wardError}</Text><Button title="Tải lại địa phương" secondary disabled={busy} onPress={() => { setProvinceLoading(true); setProvinceError(''); setWardError(''); setWards([]); setWardLoading(!!draft.provinceCode); setRetry(value => value + 1); }} /></View>}
        <Field label="Địa chỉ cụ thể *" hint="Số nhà, tên đường hoặc thôn/ấp. Tỉnh/thành và phường/xã đã chọn ở trên." value={draft.address} editable={!busy} multiline maxLength={1000} onChangeText={value => field('address', value)} />
        <View style={styles.roles}>
          {([{ key: 'setAsPickup', title: 'Dùng làm địa chỉ lấy hàng', locked: !!branch?.isPickup || purpose === 'pickup' }, { key: 'setAsReturn', title: 'Dùng làm địa chỉ trả hàng', locked: !!branch?.isReturn || purpose === 'return' }] as const).map(role => <Pressable key={role.key} accessibilityRole="checkbox" accessibilityLabel={role.title} accessibilityState={{ checked: !!draft[role.key], disabled: busy || role.locked }} aria-checked={!!draft[role.key]} disabled={busy || role.locked} onPress={() => { setDraft(current => ({ ...current, [role.key]: !current[role.key] })); setError(''); }} style={styles.role}><View style={[styles.checkbox, draft[role.key] && styles.checked]}>{draft[role.key] && <Check size={15} color={colors.surface} />}</View><Text style={ui.body}>{role.title}</Text></Pressable>)}
          <Text style={ui.small}>{draft.setAsPickup ? 'Khi lưu, hệ thống kiểm tra và kết nối kho lấy hàng với đơn vị vận chuyển. Địa chỉ đang dùng sẽ được thay thế sau khi lưu thành công.' : 'Chọn vai trò để dùng địa chỉ này cho việc lấy hàng hoặc nhận hàng trả về.'}</Text>
        </View>
        {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
        {error.includes('tải lại') && <Button title="Đóng và tải lại chi nhánh" secondary disabled={busy} onPress={() => { close(); reload(); }} />}
        <View style={styles.actions}><View style={styles.action}><Button title="Hủy" secondary disabled={busy} onPress={close} /></View><View style={styles.action}><Button title={busy ? 'Đang kiểm tra và lưu…' : 'Lưu địa chỉ'} disabled={busy || provinceLoading || wardLoading || !!provinceError || !!wardError} onPress={() => void submit()} /></View></View>
      </ScrollView>
    </View></View>
  </Modal>;
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(22,25,39,.4)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  dialog: { width: '100%', maxWidth: 560, maxHeight: '90%', backgroundColor: colors.surface, borderRadius: 14, padding: 20, gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'space-between' }, close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  fields: { gap: 16 }, actions: { flexDirection: 'row', gap: 12 }, action: { flex: 1 },
  roles: { gap: 8 }, role: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }, checkbox: { width: 22, height: 22, borderWidth: 1, borderColor: colors.muted, borderRadius: 5, alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction },
});
