import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Handshake, Plus } from 'lucide-react-native';
import { colors } from '../../theme';

export function AffiliateWorkspaceHeader({ onAdd }: { onAdd: () => void }) {
  return <View style={s.header}><View style={s.heading}><View style={s.headingIcon}><Handshake size={30} color={colors.primaryInk} strokeWidth={1.8} aria-hidden /></View><View style={{ flex: 1, gap: 4 }}><Text role="heading" aria-level={1} style={s.title}>Affiliate sản phẩm</Text><Text style={s.subtitle}>Đưa sản phẩm của shop đến nhiều khách hàng hơn và chủ động quản lý chi phí hoa hồng.</Text></View></View><Pressable accessibilityRole="button" onPress={onAdd} style={({ pressed }) => [s.add, pressed && { opacity: .8 }]}><Plus size={19} color="#FFF" aria-hidden /><Text style={s.addText}>Thêm sản phẩm Affiliate</Text></Pressable></View>;
}
const s = StyleSheet.create({
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 2 }, heading: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 240 }, headingIcon: { width: 54, height: 54, borderRadius: 16, backgroundColor: '#FFE9E9', alignItems: 'center', justifyContent: 'center' }, title: { color: '#22242B', fontSize: 22, lineHeight: 27, fontWeight: '800' }, subtitle: { color: '#687082', fontSize: 12, lineHeight: 18 }, add: { minHeight: 42, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 14, backgroundColor: colors.primaryAction }, addText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});
