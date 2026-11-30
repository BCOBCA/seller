import { Platform, StyleSheet } from 'react-native';

export const colors = {
  primary: '#DF403B', primaryInk: '#BC302C', primaryAction: '#CE3732', background: '#F3F3F7', surface: '#FFFFFF', text: '#24242B', muted: '#696B77',
  border: '#E8E8ED', gold: '#F6CC53', primarySoft: '#FCECEB', green: '#28734C', greenSoft: '#EAF4EE',
  amber: '#8B590B', amberSoft: '#FFF4DA', blue: '#345A9B', blueSoft: '#EDF2FB',
};
export const sectionHeading = { accessibilityRole: 'header' as const, ...(Platform.OS === 'web' ? { 'aria-level': 2 } : {}) };
export const money = (value: number) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value)} ₫`;
export const dateTime = (value: string) => new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value));
export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, gap: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  card: { backgroundColor: colors.surface, borderRadius: 10, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontSize: 18, lineHeight: 25, fontWeight: '700' },
  body: { color: colors.text, fontSize: 14, lineHeight: 21 },
  small: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  label: { color: colors.text, fontSize: 13, lineHeight: 19, fontWeight: '600' },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.text, backgroundColor: colors.surface },
  divider: { height: 1, backgroundColor: colors.border },
  error: { color: '#B52C28', fontSize: 13, lineHeight: 20 },
});
