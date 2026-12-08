import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, Filter, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { AffiliateProductFilters } from '../../features/affiliate';
import { colors } from '../../theme';

export const affiliateProductStatuses = [{ key: '', label: 'Tất cả' }, { key: 'ACTIVE', label: 'Đang tham gia' }, { key: 'DISABLED', label: 'Chưa tham gia' }, { key: 'SUSPENDED', label: 'Đình chỉ' }];
export const affiliateCommissionRanges = [{ key: '', label: 'Mọi tỷ lệ' }, { key: '0-0.05', label: 'Đến 5%' }, { key: '0.05-0.10', label: '5% – 10%' }, { key: '0.10-0.15', label: '10% – 15%' }, { key: '0.15-0.25', label: '15% – 25%' }];
export function AffiliateMobileFilter({ filters, onChange }: { filters: AffiliateProductFilters; onChange: (value: Partial<AffiliateProductFilters>) => void }) {
  const [open, setOpen] = useState(false);
  const count = Number(!!filters.status) + Number(!!filters.commissionRange);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Mở bộ lọc Affiliate" accessibilityState={{ expanded: open }} onPress={() => setOpen(true)} style={({ pressed }) => [s.select, { flexShrink: 0 }, count > 0 && { borderColor: colors.primary, backgroundColor: colors.primarySoft }, pressed && { opacity: .65 }]}>
      <Filter size={16} color={count ? colors.primaryInk : colors.text} /><Text style={[s.selectText, count > 0 && { color: colors.primaryInk }]}>Bộ lọc{count ? ` (${count})` : ''}</Text>
    </Pressable>
    <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={s.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng bộ lọc Affiliate" onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} />
        <View role="dialog" accessibilityViewIsModal accessibilityLabel="Bộ lọc Affiliate" style={{ width: '100%', maxWidth: 390, maxHeight: '85%' }}>
          <ScrollView showsVerticalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 1 }}><AffiliateFilterPanel filters={filters} onChange={onChange} compact /></ScrollView>
        </View>
      </View>
    </Modal>
  </>;
}
export function AffiliateFilterPanel({ filters, onChange, compact = false }: { filters: AffiliateProductFilters; onChange: (value: Partial<AffiliateProductFilters>) => void; compact?: boolean }) {
  return <View style={[s.panel, compact && { width: '100%' }]}>
    <View style={s.filterHeader}><Filter size={17} color={colors.text} aria-hidden /><Text style={s.heading}>Bộ lọc</Text></View>
    <View style={[s.groups, compact && { flexDirection: 'row', flexWrap: 'wrap', gap: 20 }]}>{[
      { label: 'Trạng thái', field: 'status' as const, items: affiliateProductStatuses },
      { label: 'Tổng hoa hồng CTV', field: 'commissionRange' as const, items: affiliateCommissionRanges },
    ].map(group => <View key={group.field} role={group.field === 'status' ? 'radiogroup' : 'group'} accessibilityLabel={group.label} style={s.group}><Text style={s.heading}>{group.label}</Text>{group.items.filter(option => group.field === 'status' || option.key).map(option => {
      const selected = filters[group.field] === option.key;
      return <Pressable key={option.key} accessibilityRole={group.field === 'status' ? 'radio' : 'checkbox'} aria-checked={selected} accessibilityLabel={option.label} onPress={() => onChange({ [group.field]: group.field === 'commissionRange' && selected ? '' : option.key })} style={({ pressed }) => [s.choice, compact && { minHeight: 44 }, pressed && { opacity: .65 }]}><View style={[s.radio, group.field === 'commissionRange' && { borderRadius: 4 }, selected && s.radioSelected]}>{selected && (group.field === 'status' ? <View style={s.radioDot} /> : <Check size={11} strokeWidth={3} color="#FFF" />)}</View><Text style={[s.choiceText, selected && { color: colors.primaryInk, fontWeight: '700' }]}>{option.label}</Text></Pressable>;
    })}</View>)}</View>
  </View>;
}
export function AffiliateSelect({ label, value, options, Icon, onChange }: { label: string; value: string; options: { key: string; label: string }[]; Icon: LucideIcon; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return <><Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${options.find(option => option.key === value)?.label ?? ''}`} aria-expanded={open} onPress={() => setOpen(true)} style={({ pressed }) => [s.select, pressed && { backgroundColor: '#FFF3F2' }]}><Icon size={16} color={colors.text} aria-hidden /><Text numberOfLines={1} style={s.selectText}>{options.find(option => option.key === value)?.label ?? label}</Text><ChevronDown size={14} color={colors.muted} aria-hidden /></Pressable>
    <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}><View style={s.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Đóng lựa chọn" onPress={() => setOpen(false)} style={StyleSheet.absoluteFill} /><View role="dialog" accessibilityViewIsModal accessibilityLabel={label} style={s.dialog}><View style={s.dialogHeader}><Text style={s.dialogTitle}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={() => setOpen(false)} style={s.close}><X size={20} color={colors.muted} /></Pressable></View><ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 350 }}><View role="radiogroup" accessibilityLabel={label}>{options.map(option => <Pressable key={option.key} accessibilityRole="radio" aria-checked={value === option.key} onPress={() => { onChange(option.key); setOpen(false); }} style={[s.option, value === option.key && { backgroundColor: '#FFF2F1' }]}><Text style={[s.selectText, value === option.key && { color: colors.primaryInk, fontWeight: '600' }]}>{option.label}</Text>{value === option.key && <Check size={17} color={colors.primaryInk} />}</Pressable>)}</View></ScrollView></View></View></Modal>
  </>;
}
const s = StyleSheet.create({
  panel: { width: 184, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#EBEDF2', borderRadius: 12, overflow: 'hidden', alignSelf: 'flex-start' }, filterHeader: { paddingHorizontal: 15, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F5F6F8' }, heading: { color: colors.text, fontSize: 12, lineHeight: 17, fontWeight: '700' }, groups: { padding: 12, gap: 12 }, group: { gap: 0 }, choice: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 24 }, choiceText: { color: '#596170', fontSize: 12, lineHeight: 17 }, radio: { width: 15, height: 15, borderWidth: 1, borderColor: '#D6D9E2', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }, radioSelected: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction }, radioDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FFF' },
  select: { minHeight: 38, maxWidth: 250, paddingHorizontal: 11, gap: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E6E8EF', borderRadius: 12, backgroundColor: '#FFF' }, selectText: { fontSize: 12, lineHeight: 17, color: colors.text, flexShrink: 1 }, overlay: { flex: 1, padding: 16, backgroundColor: '#171C2B66', alignItems: 'center', justifyContent: 'center' }, dialog: { width: '100%', maxWidth: 390, maxHeight: '85%', borderRadius: 16, padding: 12, backgroundColor: '#FFF' }, dialogHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }, dialogTitle: { color: colors.text, fontSize: 16, fontWeight: '700' }, close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }, option: { minHeight: 44, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
});
