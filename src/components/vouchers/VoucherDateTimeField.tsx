import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { CalendarDays, X } from 'lucide-react-native';
import { Field } from '../ui';
import { parseVoucherDateTime, vietnamDateTime, voucherCalendarDays } from '../../features/vouchers';
import { colors, ui } from '../../theme';

type Props = { label: string; value: string; onChange: (value: string) => void; disabled?: boolean; hint?: string };

export function VoucherDateTimeField({ label, value, onChange, disabled, hint }: Props) {
  const [open, setOpen] = useState(false);
  const displayValue = value.replace(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})$/, '$3/$2/$1 $4');
  const changeText = (text: string) => onChange(text.replace(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2})$/, '$3-$2-$1 $4'));
  return <View style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <View style={{ flex: 1 }}><Field compact label={label} value={displayValue} onChangeText={changeText} editable={!disabled} placeholder="DD/MM/YYYY HH:mm" maxLength={16} autoCapitalize="none" /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Chọn lịch cho ${label.replace(' *', '')}`} accessibilityState={{ disabled: !!disabled, expanded: open }} disabled={disabled} onPress={() => setOpen(true)} style={{ minHeight: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primarySoft, borderRadius: 8, opacity: disabled ? 0.45 : 1 }}><CalendarDays size={18} color={colors.primaryInk} /><Text style={[ui.label, { color: colors.primaryInk }]}>Chọn lịch</Text></Pressable>
    </View>
    <Text style={ui.small}>{hint ?? 'Chọn từ lịch hoặc nhập DD/MM/YYYY HH:mm. Giờ Việt Nam (UTC+7).'}</Text>
    {open && <VoucherCalendar label={label} value={value} onClose={() => setOpen(false)} onApply={next => { onChange(next); setOpen(false); }} />}
  </View>;
}

export function VoucherCalendar({ label, value, onClose, onApply }: { label: string; value: string; onClose: () => void; onApply: (value: string) => void }) {
  const controlSize = Platform.OS === 'web' ? 32 : 44;
  const daySize = Platform.OS === 'web' ? 34 : 44;
  const [initial] = useState(() => Number.isFinite(parseVoucherDateTime(value)) ? value : vietnamDateTime(new Date().toISOString()));
  const [date, setDate] = useState(initial.slice(0, 10));
  const [month, setMonth] = useState(initial.slice(0, 7));
  const [hour, setHour] = useState(initial.slice(11, 13)), [minute, setMinute] = useState(initial.slice(14, 16));
  const [year, monthNumber] = month.split('-').map(Number);
  const chosen = `${date} ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  const valid = /^\d{1,2}$/.test(hour) && /^\d{1,2}$/.test(minute) && Number.isFinite(parseVoucherDateTime(chosen));
  const move = (offset: number) => {
    const next = new Date(`${month}-01T00:00:00Z`); next.setUTCMonth(next.getUTCMonth() + offset);
    if (next.getUTCFullYear() >= 1 && next.getUTCFullYear() <= 9999) setMonth(next.toISOString().slice(0, 7));
  };
  const monthLabel = new Intl.DateTimeFormat('vi-VN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
  return <Modal transparent visible animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#00000066' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng nền lịch" onPress={onClose} style={{ position: 'absolute', inset: 0 }} />
        <View accessibilityViewIsModal style={[ui.card, { width: '100%', maxWidth: 380, maxHeight: '90%', padding: 12, gap: 8 }]}>
          <View style={ui.between}><Text accessibilityRole="header" style={[ui.title, { flex: 1, fontSize: 16, lineHeight: 22 }]}>Chọn {label.replace(' *', '').toLowerCase()}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng lịch" onPress={onClose} style={{ minWidth: controlSize, minHeight: controlSize, alignItems: 'center', justifyContent: 'center' }}><X size={18} color={colors.text} /></Pressable></View>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
            <View style={ui.between}>
              <Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" onPress={() => move(-1)} style={{ minWidth: controlSize, minHeight: controlSize, alignItems: 'center', justifyContent: 'center' }}><Text style={[ui.title, { color: colors.primaryInk }]}>‹</Text></Pressable>
              <Text accessibilityLiveRegion="polite" style={ui.label}>{monthLabel}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={() => move(1)} style={{ minWidth: controlSize, minHeight: controlSize, alignItems: 'center', justifyContent: 'center' }}><Text style={[ui.title, { color: colors.primaryInk }]}>›</Text></Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => <View key={day} style={{ width: '14.285714%', alignItems: 'center', paddingVertical: 4 }}><Text style={ui.small}>{day}</Text></View>)}
              {voucherCalendarDays(year, monthNumber).map((day, index) => {
                const next = `${month}-${String(day).padStart(2, '0')}`, selected = next === date;
                return day === null ? <View key={index} style={{ width: '14.285714%', minHeight: daySize }} /> : <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Ngày ${day}/${monthNumber}/${year}`} accessibilityState={{ selected }} onPress={() => setDate(next)} style={{ width: '14.285714%', minHeight: daySize, justifyContent: 'center', alignItems: 'center', borderRadius: 6, backgroundColor: selected ? colors.primaryAction : colors.surface }}><Text style={[ui.body, { fontSize: 13, color: selected ? colors.surface : colors.text, fontWeight: selected ? '700' : '400' }]}>{day}</Text></Pressable>;
              })}
            </View>
            <Text style={ui.small}>Ngày đã chọn: {date.split('-').reverse().join('/')}</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}><Field compact label="Giờ (00–23)" value={hour} onChangeText={setHour} keyboardType="numeric" maxLength={2} selectTextOnFocus /></View>
              <View style={{ flex: 1 }}><Field compact label="Phút (00–59)" value={minute} onChangeText={setMinute} keyboardType="numeric" maxLength={2} selectTextOnFocus /></View>
            </View>
            <Text style={ui.small}>Giờ Việt Nam (UTC+7) · định dạng 24 giờ.</Text>
            {!valid && <Text accessibilityRole="alert" style={ui.error}>Nhập giờ từ 00 đến 23 và phút từ 00 đến 59.</Text>}
          </ScrollView>
          <View style={[ui.row, { justifyContent: 'flex-end', gap: 8 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Hủy" onPress={onClose} style={{ minHeight: controlSize, paddingHorizontal: 12, paddingVertical: 6, justifyContent: 'center', borderRadius: 6, backgroundColor: colors.primarySoft }}><Text style={{ color: colors.primaryInk, fontSize: 12, fontWeight: '600' }}>Hủy</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Áp dụng" accessibilityState={{ disabled: !valid }} disabled={!valid} onPress={() => { if (valid) onApply(chosen); }} style={{ minHeight: controlSize, paddingHorizontal: 12, paddingVertical: 6, justifyContent: 'center', borderRadius: 6, backgroundColor: colors.primaryAction, opacity: valid ? 1 : 0.45 }}><Text style={{ color: colors.surface, fontSize: 12, fontWeight: '600' }}>Áp dụng</Text></Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
