import React, { useCallback, useEffect, useRef } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { StyleProp, TextInputProps, TextStyle, ViewStyle } from 'react-native';
import { ArrowLeft, Coffee, Gift, Leaf, PackageOpen, RotateCw, Search, Shirt, Store } from 'lucide-react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { colors, ui } from '../theme';
import { statusLabels } from '../features/model';
import type { OrderStatus, ProductArt } from '../features/model';
import { DESKTOP_HEADER_WIDTH } from '../navigation/tabs';
import { useSeller } from '../features/store';
import { apiBaseUrl } from '../services/api';
import { AutoGrowingTextInput } from './AutoGrowingTextInput';
import { enableHorizontalMouseDrag } from './horizontal-mouse-drag';

export function Page({ title, titleStyle, subtitle, children, action, headerAction, back = false, maxWidth = 760, showHeader = true, compact = false, backgroundColor }: {
  title: string; titleStyle?: StyleProp<TextStyle>; subtitle?: string; children: React.ReactNode; action?: React.ReactNode; headerAction?: React.ReactNode; back?: boolean; maxWidth?: number; showHeader?: boolean; compact?: boolean; backgroundColor?: string;
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { reload } = useSeller();
  const headingRef = useRef<React.ElementRef<typeof Text>>(null);
  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web') headingRef.current?.focus();
  }, []));
  return <KeyboardAvoidingView style={[ui.page, backgroundColor ? { backgroundColor } : undefined]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.content, { maxWidth }, compact && { gap: 10 }]}>
      {width < DESKTOP_HEADER_WIDTH && <View style={styles.brandLine}>
        <View style={ui.row}><Store size={16} color={colors.primary} /><Text style={styles.brand}>BCOBCA <Text style={{ color: colors.muted, fontWeight: '500' }}>SELLER</Text></Text></View>
        <Text style={styles.demo}>SELLER CENTER</Text>
      </View>}
      {showHeader && <View style={[ui.between, compact && { flexWrap: 'wrap' }]}>
        <View style={[ui.row, { flex: 1 }, compact && { minWidth: 180 }]}>
          {back && <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={styles.back}><ArrowLeft size={compact ? 18 : 22} color={colors.text} /></Pressable>}
          <View style={{ flex: 1, gap: 4 }}><Text ref={headingRef} {...(Platform.OS === 'web' ? { tabIndex: -1 } : {})} accessibilityRole="header" style={[styles.pageTitle, compact && { fontSize: 18, lineHeight: 25 }, titleStyle]}>{title}</Text>{subtitle && <Text style={[ui.small, compact && { fontSize: 10, lineHeight: 16 }]}>{subtitle}</Text>}</View>
        </View>
        <View style={[ui.row, { marginLeft: 'auto' }]}>{headerAction}{action ?? <Pressable accessibilityRole="button" accessibilityLabel="Tải lại dữ liệu cửa hàng" onPress={() => void reload()} style={styles.back}><RotateCw size={compact ? 16 : 20} color={colors.primary} /></Pressable>}</View>
      </View>}
      {children}
      <Text style={[ui.small, { textAlign: 'center' }, compact && { fontSize: 10, lineHeight: 16 }]}>Dữ liệu cửa hàng từ hệ thống</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[ui.card, style]}>{children}</View>;
}

export function Button({ title, onPress, secondary = false, icon, disabled = false, compact = false }: {
  title: string; onPress: () => void; secondary?: boolean; icon?: React.ReactNode; disabled?: boolean; compact?: boolean;
}) {
  const desktop = useWindowDimensions().width >= 1024;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, compact && { minHeight: desktop ? 36 : 44, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 6 }, secondary && styles.secondary, { opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}>
    {icon}<Text style={[styles.buttonText, compact && { fontSize: 12, lineHeight: 17 }, secondary && { color: colors.primaryInk }]}>{title}</Text>
  </Pressable>;
}

export function Field({ label, hint, labelAction, autoGrow = false, compact = false, ...props }: TextInputProps & { label: string; hint?: string; labelAction?: React.ReactNode; autoGrow?: boolean; compact?: boolean }) {
  const desktop = useWindowDimensions().width >= 1000;
  const Input = autoGrow && props.multiline ? AutoGrowingTextInput : TextInput;
  const labelText = <Text style={[ui.label, compact && { fontSize: 12, lineHeight: 17 }]}>{label}</Text>;
  return <View style={{ gap: compact ? 5 : 6 }}>{labelAction ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>{labelText}{labelAction}</View> : labelText}
    <Input accessibilityLabel={label} placeholderTextColor={colors.muted} {...props} style={[ui.input, compact && styles.compactInput, compact && !desktop && { minHeight: 44, fontSize: 13, paddingVertical: 11 }, props.multiline && { minHeight: 79, textAlignVertical: 'top' }, props.style]} />
    {hint && <Text style={ui.small}>{hint}</Text>}
  </View>;
}

export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (value: string) => void; placeholder: string }) {
  return <View style={[ui.row, ui.input]}><Search size={19} color={colors.muted} />
    <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, fontSize: 13, minHeight: 26 }} returnKeyType="search" />
  </View>;
}

export function Chips<T extends string>({ options, value, onChange, compact = false, mouseDrag = false }: { options: { key: T; label: string }[]; value: T; onChange: (value: T) => void; compact?: boolean; mouseDrag?: boolean }) {
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !mouseDrag) return;
    const element = scroll.current?.getScrollableNode() as HTMLElement | undefined;
    if (element) return enableHorizontalMouseDrag(element);
  }, [mouseDrag]);
  return <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: compact ? 6 : 8, paddingVertical: 2 }}>
    {options.map(option => <Pressable key={option.key} accessibilityRole="button" accessibilityState={{ selected: value === option.key }} onPress={() => onChange(option.key)} style={[styles.chip, compact && styles.compactChip, value === option.key && styles.selectedChip]}>
      <Text style={[ui.label, compact && { fontSize: 11, lineHeight: 16, fontWeight: '600' }, { color: value === option.key ? colors.primaryInk : colors.muted }]}>{option.label}</Text>
    </Pressable>)}
  </ScrollView>;
}

export function StatusBadge({ status, compact = false }: { status: OrderStatus; compact?: boolean }) {
  const tone = (status === 'completed' || status === 'delivered') ? [colors.greenSoft, colors.green] : status === 'shipping' ? [colors.blueSoft, colors.blue] : status === 'cancelled' ? [colors.background, colors.muted] : [colors.amberSoft, colors.amber];
  return <View style={[styles.badge, compact && { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }, { backgroundColor: tone[0] }]}><Text style={{ color: tone[1], fontSize: compact ? 10 : 11, lineHeight: 16, fontWeight: '600' }}>{statusLabels[status]}</Text></View>;
}

export function ProductPicture({ art, size = 64, imageUrl, fit = 'cover' }: { art: ProductArt; size?: number; imageUrl?: string; fit?: 'cover' | 'contain' }) {
  if (imageUrl) return <Image accessibilityLabel="Ảnh sản phẩm" source={{ uri: imageUrl.startsWith('/') ? `${apiBaseUrl.replace(/\/api\/?$/, '')}${imageUrl}` : imageUrl }} style={{ width: size, height: size, borderRadius: 8, backgroundColor: colors.background }} resizeMode={fit} />;
  const palette = { tea: ['#EAF0E3', '#64784B'], coffee: ['#F1E9DF', '#8F6946'], shirt: ['#E7EDF5', '#5B7190'], gift: ['#F8E8E6', '#B6635E'] };
  const Icon = { tea: Leaf, coffee: Coffee, shirt: Shirt, gift: Gift }[art];
  return <View style={{ width: size, height: size, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: palette[art][0] }}>
    <Icon size={size * 0.48} strokeWidth={1.4} color={palette[art][1]} />
  </View>;
}

export function EmptyState({ title = 'Chưa có kết quả', message = 'Thử đổi từ khóa hoặc bộ lọc để tìm lại.', children }: { title?: string; message?: string; children?: React.ReactNode }) {
  return <Card style={{ alignItems: 'center', paddingVertical: 32 }}><PackageOpen size={40} color={colors.muted} /><Text style={ui.title}>{title}</Text><Text style={[ui.muted, { textAlign: 'center' }]}>{message}</Text>{children}</Card>;
}

const styles = StyleSheet.create({
  brandLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 8 },
  brand: { fontSize: 12, letterSpacing: 1.2, color: colors.primaryInk, fontWeight: '800' },
  demo: { fontSize: 10, letterSpacing: 0.8, color: colors.muted, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: colors.border, borderRadius: 4 },
  pageTitle: { color: colors.text, fontSize: 22, lineHeight: 29, fontWeight: '700', letterSpacing: -0.6 },
  back: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  button: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.primaryAction, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondary: { backgroundColor: colors.primarySoft },
  buttonText: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: colors.surface, flexShrink: 1, textAlign: 'center' },
  chip: { minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  compactChip: { minHeight: 36, paddingHorizontal: 8, borderRadius: 6 },
  selectedChip: { backgroundColor: colors.primarySoft, borderColor: '#EDB7B4' },
  compactInput: { minHeight: 36, paddingHorizontal: 11, paddingVertical: 7, fontSize: 12, lineHeight: 19, borderColor: '#DFE2EA', backgroundColor: '#F8F9FB' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5, alignSelf: 'flex-start' },
});
