import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Check, FileText, Percent, TicketPercent, X } from 'lucide-react-native';
import { Button } from '../ui';
import { applyVoucherDescriptionTemplate, type VoucherDescriptionProduct, type VoucherDraft } from '../../features/vouchers';
import { colors, ui } from '../../theme';

const templates = [
  { type: 'FIXED', title: 'Giảm số tiền', caption: 'Ưu đãi với mức tiền cố định.', example: 'Ví dụ: Giảm 20.000đ', Icon: TicketPercent },
  { type: 'PERCENT', title: 'Giảm phần trăm', caption: 'Ưu đãi theo tỷ lệ, có mức tối đa.', example: 'Ví dụ: Giảm 10%, tối đa 50.000đ', Icon: Percent },
] as const;

export function VoucherDescriptionTemplates({ draft, products, automatic, disabled, onApply }: {
  draft: VoucherDraft; products: readonly VoucherDescriptionProduct[]; automatic: boolean; disabled: boolean; onApply: (type: VoucherDraft['discountType']) => void;
}) {
  const [open, setOpen] = useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Chọn mẫu mô tả" accessibilityState={{ disabled, expanded: open }} disabled={disabled} hitSlop={6} onPress={() => setOpen(true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32, paddingHorizontal: 6, borderRadius: 5, backgroundColor: pressed ? colors.primarySoft : 'transparent', opacity: disabled ? 0.45 : 1 })}>
      <FileText size={14} color={colors.primaryInk} /><Text style={{ color: colors.primaryInk, fontSize: 12, fontWeight: '600' }}>Mẫu mô tả</Text>
    </Pressable>
    {open && <TemplatePicker draft={draft} products={products} automatic={automatic} onClose={() => setOpen(false)} onApply={type => { onApply(type); setOpen(false); }} />}
  </>;
}

export function TemplatePicker({ draft, products = [], automatic, onClose, onApply }: {
  draft: VoucherDraft; products?: readonly VoucherDescriptionProduct[]; automatic: boolean; onClose: () => void; onApply: (type: VoucherDraft['discountType']) => void;
}) {
  const [selected, setSelected] = useState(draft.discountType);
  const preview = applyVoucherDescriptionTemplate(draft, selected, products);
  return <Modal transparent visible animationType="fade" onRequestClose={onClose}>
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#00000066' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng nền chọn mẫu" onPress={onClose} style={{ position: 'absolute', inset: 0 }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 640, maxHeight: '90%', padding: 20, gap: 16, borderRadius: 16, backgroundColor: colors.surface }}>
        <View style={ui.between}><View style={{ flex: 1, gap: 4 }}><Text accessibilityRole="header" style={ui.title}>Chọn mẫu mô tả</Text><Text style={ui.small}>Nội dung rõ ràng, thống nhất khi khách xem voucher.</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng chọn mẫu" onPress={onClose} style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}><X size={22} color={colors.text} /></Pressable></View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16 }}>
          <View accessibilityRole="radiogroup" accessibilityLabel="Loại mẫu mô tả" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {templates.map(({ type, title, caption, example, Icon }) => <Pressable key={type} accessibilityRole="radio" accessibilityLabel={`Mẫu ${title.toLowerCase()}`} accessibilityState={{ checked: selected === type }} aria-checked={selected === type} onPress={() => setSelected(type)} style={({ pressed }) => ({ flexGrow: 1, flexBasis: 220, gap: 8, padding: 14, borderWidth: 1, borderRadius: 10, borderColor: selected === type ? colors.primary : colors.border, backgroundColor: selected === type || pressed ? colors.primarySoft : colors.surface })}>
              <View style={ui.between}><Icon size={23} color={selected === type ? colors.primaryInk : colors.muted} /><View style={{ width: 20, height: 20, borderWidth: 1, borderRadius: 10, borderColor: selected === type ? colors.primaryAction : colors.border, backgroundColor: selected === type ? colors.primaryAction : colors.surface, alignItems: 'center', justifyContent: 'center' }}>{selected === type && <Check size={13} color={colors.surface} />}</View></View>
              <Text style={[ui.label, selected === type && { color: colors.primaryInk }]}>{title}</Text><Text style={ui.small}>{caption}</Text><Text style={[ui.small, { color: colors.text }]}>{example}</Text>
            </Pressable>)}
          </View>
          <View style={{ gap: 10, padding: 16, borderRadius: 10, backgroundColor: colors.background }}><Text style={ui.label}>Khách hàng sẽ đọc</Text><Text style={[ui.body, { lineHeight: 24 }]}>{preview.description}</Text></View>
          <Text style={ui.small}>{selected !== draft.discountType ? 'Mẫu này đổi loại giảm giá. Bạn cần nhập lại giá trị giảm ở phần Giá trị và giới hạn.' : 'Số tiền, tỷ lệ và điều kiện lấy từ voucher đang nhập. Các phần trong [ngoặc] sẽ được điền khi bạn hoàn tất thông tin.'}</Text>
          {!!draft.description.trim() && !automatic && <Text style={[ui.small, { color: colors.amber }]}>Áp dụng mẫu sẽ thay nội dung mô tả hiện tại.</Text>}
        </ScrollView>
        <View style={[ui.row, { justifyContent: 'flex-end', flexWrap: 'wrap' }]}><Button compact secondary title="Để sau" onPress={onClose} /><Button compact title={draft.description.trim() && !automatic ? 'Thay bằng mẫu này' : 'Dùng mẫu này'} onPress={() => onApply(selected)} /></View>
      </View>
    </View>
  </Modal>;
}
