import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Check, ChevronDown, Search, X } from 'lucide-react-native';
import { findBank, searchBanks, type BankDirectoryEntry } from '../../services/bank-directory';
import { BankLogo } from './BankLogo';
import { colors } from '../../theme';

export function BankPicker({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (name: string) => void }) {
  const [open, setOpen] = useState(false), [search, setSearch] = useState('');
  const selected = findBank(value);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Chọn ngân hàng" accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => { setSearch(''); setOpen(true); }} style={[s.trigger, { opacity: disabled ? 0.5 : 1 }]}>
      {selected && <BankLogo name={selected.code} />}<Text style={{ flex: 1, fontSize: 13, color: value ? colors.text : colors.muted }}>{selected?.shortName ?? (value || 'Chọn ngân hàng thụ hưởng')}</Text><ChevronDown size={17} color="#8991A2" />
    </Pressable>
    {open && <BankPickerDialog value={value} search={search} onSearch={setSearch} onClose={() => setOpen(false)} onSelect={bank => { if (!disabled) { onChange(bank.shortName); setOpen(false); } }} />}
  </>;
}
export function BankPickerDialog({ value, search, onSearch, onClose, onSelect }: { value: string; search: string; onSearch: (text: string) => void; onClose: () => void; onSelect: (bank: BankDirectoryEntry) => void }) {
  const { height } = useWindowDimensions();
  const selected = findBank(value);
  const banks = searchBanks(search);
  return <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <View style={s.overlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng danh sách ngân hàng" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} />
      <View accessibilityViewIsModal role="dialog" accessibilityLabel="Danh sách ngân hàng" style={[s.dialog, { maxHeight: Math.max(220, height - 40) }]}>
        <View style={s.header}><View style={{ flex: 1, gap: 4 }}><Text accessibilityRole="header" style={s.title}>Chọn ngân hàng</Text><Text style={s.caption}>Chọn ngân hàng của tài khoản nhận tiền</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng bộ chọn ngân hàng" onPress={onClose} style={s.close}><X size={20} color="#7C8496" /></Pressable></View>
        <View style={s.search}><Search size={17} color="#8D95A4" /><TextInput autoFocus accessibilityLabel="Tìm ngân hàng" placeholder="Tìm tên hoặc mã ngân hàng..." value={search} onChangeText={onSearch} autoCorrect={false} autoCapitalize="none" style={{ flex: 1, minWidth: 0, height: 42, fontSize: 13, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 }} /></View>
        <FlatList data={banks} keyExtractor={bank => bank.code} keyboardShouldPersistTaps="handled" style={{ height: Math.min(420, Math.max(120, height - 220), Math.max(80, banks.length * 60)), flexShrink: 1 }} showsVerticalScrollIndicator={false} renderItem={({ item: bank }) => {
          const checked = bank.code === selected?.code;
          return <Pressable accessibilityRole="radio" accessibilityLabel={`${bank.shortName}, ${bank.name}`} accessibilityState={{ checked }} onPress={() => onSelect(bank)} style={({ pressed }) => [s.bank, { backgroundColor: checked ? '#FFF2F3' : pressed ? '#F6F7FA' : '#FFFFFF' }]}><BankLogo name={bank.code} /><View style={{ flex: 1, minWidth: 0, gap: 3 }}><Text style={{ color: checked ? colors.primary : colors.text, fontWeight: '600', fontSize: 13 }}>{bank.shortName}</Text><Text numberOfLines={2} style={s.caption}>{bank.name}</Text></View>{checked && <Check size={17} color={colors.primary} />}</Pressable>;
        }} ListEmptyComponent={<Text style={{ ...s.caption, textAlign: 'center', padding: 24 }}>Không tìm thấy ngân hàng phù hợp.</Text>} />
      </View>
    </View>
  </Modal>;
}
const s = StyleSheet.create({
  trigger: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#E2E5EE', backgroundColor: '#FFFFFF', borderRadius: 9, paddingHorizontal: 11, paddingVertical: 5 },
  overlay: { flex: 1, padding: 16, justifyContent: 'center', alignItems: 'center', backgroundColor: '#14203566' }, dialog: { width: '100%', maxWidth: 440, padding: 16, borderRadius: 17, backgroundColor: '#FFFFFF', gap: 12, boxShadow: '0 16px 60px #17213B30' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 }, title: { fontSize: 17, lineHeight: 24, fontWeight: '700', color: colors.text }, caption: { fontSize: 11, lineHeight: 16, color: '#858D9E' }, close: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center', borderRadius: 18, backgroundColor: '#F6F7FA' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#E3E7F0', borderRadius: 9, paddingHorizontal: 10 }, bank: { minHeight: 59, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 9, paddingVertical: 10, borderRadius: 9 },
});
