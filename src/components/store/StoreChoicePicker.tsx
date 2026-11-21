import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Check, ChevronDown, X } from 'lucide-react-native';
import { SearchField } from '../ui';
import { colors, ui } from '../../theme';

export function StoreChoicePicker({ label, options, selected, onChange, editable, nationwide = false, single = false, compact = false }: {
  label: string; options: { id: string; name: string }[]; selected: string[]; onChange: (ids: string[]) => void; editable: boolean; nationwide?: boolean; single?: boolean; compact?: boolean;
}) {
  const desktop = useWindowDimensions().width >= 1000;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const items = options.filter(option => option.name.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')));
  const toggle = (id: string) => {
    if (single) { onChange([id]); setOpen(false); return; }
    if (nationwide && id === 'Toàn quốc') { onChange(selected.includes(id) ? [] : [id]); return; }
    const previous = nationwide ? selected.filter(value => value !== 'Toàn quốc') : selected;
    onChange(previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  };
  const names = selected.map(id => options.find(option => option.id === id)?.name ?? id).join(', ');
  return <View style={styles.group}>
    <Text style={[ui.label, compact && { fontSize: 12, lineHeight: 17 }]}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Chọn ${label.toLowerCase()}`} accessibilityState={{ disabled: !editable, expanded: open }} disabled={!editable} onPress={() => { setQuery(''); setOpen(true); }} style={({ pressed }) => [styles.trigger, compact && styles.compactTrigger, compact && !desktop && { minHeight: 44, paddingVertical: 11 }, pressed && styles.pressed]}><Text style={[ui.body, styles.value, compact && { fontSize: desktop ? 12 : 14, lineHeight: 20 }]}>{names || 'Chưa thiết lập'}</Text>{editable && <ChevronDown size={compact ? 16 : 18} color={colors.muted} />}</Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}><View style={styles.scrim}><View accessibilityViewIsModal style={styles.dialog}><View style={styles.heading}><Text style={ui.title}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Đóng ${label.toLowerCase()}`} onPress={() => setOpen(false)} style={styles.close}><X size={20} color={colors.muted} /></Pressable></View><SearchField value={query} onChangeText={setQuery} placeholder={`Tìm ${label.toLowerCase()}`} /><ScrollView showsVerticalScrollIndicator={false} style={styles.list}>{items.map(option => <Pressable key={option.id} accessibilityRole={single ? 'radio' : 'checkbox'} accessibilityState={{ checked: selected.includes(option.id) }} onPress={() => toggle(option.id)} style={({ pressed }) => [styles.option, pressed && styles.pressed]}><View style={[styles.checkbox, selected.includes(option.id) && styles.checked]}>{selected.includes(option.id) && <Check size={14} color={colors.surface} />}</View><Text style={ui.body}>{option.name}</Text></Pressable>)}{items.length === 0 && <Text style={ui.small}>Không có lựa chọn phù hợp.</Text>}</ScrollView><Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.done}><Text style={styles.doneText}>Xong</Text></Pressable></View></View></Modal>
  </View>;
}

const styles = StyleSheet.create({
  group: { gap: 6 }, trigger: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12 }, value: { flex: 1 },
  compactTrigger: { minHeight: 36, paddingVertical: 7, paddingHorizontal: 11, borderColor: '#DFE2EA', backgroundColor: '#F8F9FB' },
  scrim: { flex: 1, backgroundColor: 'rgba(22,25,39,.4)', alignItems: 'center', justifyContent: 'center', padding: 20 }, dialog: { backgroundColor: colors.surface, width: '100%', maxWidth: 460, maxHeight: '85%', borderRadius: 16, padding: 20, gap: 16 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, close: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, list: { flexShrink: 1 }, option: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 10 },
  checkbox: { width: 22, height: 22, borderRadius: 5, borderWidth: 1, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction }, pressed: { opacity: .65 }, done: { minHeight: 46, backgroundColor: colors.primaryAction, alignItems: 'center', justifyContent: 'center', borderRadius: 8 }, doneText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
});
