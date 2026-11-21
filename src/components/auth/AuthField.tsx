import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { TextInputProps } from 'react-native';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react-native';
import { colors } from '../../theme';

export function AuthField({ label, icon, password = false, ...props }: TextInputProps & { label: string; icon?: React.ReactNode; password?: boolean }) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const compact = useWindowDimensions().width >= 1000;
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.inputRow, { minHeight: compact ? 36 : 46 }, focused && styles.focused]}>
      {password ? <LockKeyhole size={16} color={colors.muted} /> : icon}
      <TextInput accessibilityLabel={label} placeholderTextColor="#7B8090" {...props} secureTextEntry={password && !showPassword} style={[styles.input, { minHeight: compact ? 34 : 44, fontSize: compact ? 12 : 16, paddingVertical: compact ? 7 : 11 }]} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      {password && <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? `Ẩn ${label.toLowerCase()}` : `Hiện ${label.toLowerCase()}`} accessibilityState={{ disabled: props.editable === false }} disabled={props.editable === false} onPress={() => setShowPassword(value => !value)} style={[styles.toggle, { width: compact ? 38 : 44, minHeight: compact ? 34 : 44 }]}>
        {showPassword ? <Eye size={17} color={colors.muted} /> : <EyeOff size={17} color={colors.muted} />}
      </Pressable>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  field: { gap: 5 },
  label: { color: colors.text, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center', minHeight: 42, borderRadius: 8, paddingLeft: 11, paddingRight: 4, borderWidth: 1, borderColor: '#DFE2EA', backgroundColor: '#F8F9FB', gap: 10 },
  focused: { borderColor: colors.primary, backgroundColor: colors.surface },
  input: { flex: 1, minWidth: 0, minHeight: 40, paddingVertical: 9, paddingHorizontal: 0, fontSize: 12, lineHeight: 20, color: colors.text },
  toggle: { width: 38, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
});
