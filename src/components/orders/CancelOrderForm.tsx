import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button } from '../ui';
import { colors, ui } from '../../theme';

export const sellerCancellationReasons = ['Hết hàng', 'Sản phẩm không đảm bảo chất lượng', 'Không thể đáp ứng thời gian giao hàng', 'Khác'] as const;
type Props = { busy?: boolean; error?: string; onSubmit: (reason: string) => void; onDismiss: () => void };

export function CancelOrderForm({ busy, error, onSubmit, onDismiss }: Props) {
  const [selected, setSelected] = useState('');
  const [custom, setCustom] = useState('');
  const reason = selected === 'Khác' ? custom.trim() : selected;
  const close = () => { if (!busy) onDismiss(); };
  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng popup hủy đơn" disabled={busy} onPress={close} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20,24,35,.4)' }} />
        <View accessibilityViewIsModal accessibilityLabel="Hủy đơn hàng của khách" style={{ width: '100%', maxWidth: 520, maxHeight: '90%', backgroundColor: colors.surface, borderRadius: 16, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Text accessibilityRole="header" style={[ui.title, { flex: 1, fontSize: 16 }]}>Lý do cửa hàng hủy đơn</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng hủy đơn" disabled={busy} onPress={close} style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center', opacity: busy ? 0.4 : 1 }}><Text aria-hidden style={{ fontSize: 26, color: colors.muted }}>×</Text></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ padding: 16, gap: 12 }}>
    <Text style={ui.small}>Chỉ hủy được đơn đang chờ xác nhận. Lý do sẽ được gửi cho khách hàng và lưu trong lịch sử đơn.</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel="Lý do cửa hàng hủy đơn">
      {sellerCancellationReasons.map(choice => <Pressable key={choice} accessibilityRole="radio" accessibilityLabel={choice} accessibilityState={{ checked: selected === choice, disabled: !!busy }} disabled={busy} onPress={() => setSelected(choice)} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: selected === choice ? 5 : 1, borderColor: selected === choice ? colors.primary : colors.muted }} />
        <Text style={{ flex: 1, fontSize: 14, color: colors.text }}>{choice}</Text>
      </Pressable>)}
    </View>
    {selected === 'Khác' && <View style={{ gap: 6 }}><Text style={ui.label}>Lý do khác (tối đa 500 ký tự)</Text><TextInput accessibilityLabel="Nhập lý do cửa hàng hủy đơn" value={custom} onChangeText={setCustom} maxLength={500} multiline editable={!busy} style={[ui.input, { minHeight: 88, textAlignVertical: 'top' }]} /></View>}
    {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 }}>
      <Button title="Giữ lại đơn hàng" secondary disabled={busy} onPress={close} />
      <Button title={busy ? 'Đang hủy…' : 'Xác nhận hủy đơn'} disabled={busy || !reason || reason.length > 500} onPress={() => { if (!busy && reason && reason.length <= 500) onSubmit(reason); }} />
    </View>
          </ScrollView>
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
