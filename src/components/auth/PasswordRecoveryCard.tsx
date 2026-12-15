import React, { useState } from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions, type TextInputProps } from 'react-native';
import { ArrowLeft, Eye, EyeOff, Headphones, LockKeyhole, Mail, Send, ShieldCheck } from 'lucide-react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import recoveryArt from '../../../assets/password-recovery-lock.png';

type Step = 'email' | 'code' | 'password' | 'done';
const fontFamily = Platform.OS === 'web' ? '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' : Platform.OS === 'ios' ? 'System' : 'sans-serif';
export function PasswordRecoveryCard({ step, email, busy, onBack, children, supportEmail = 'mxh@baochi.online' }: {
  step: Step; email: string; busy: boolean; onBack: () => void; children: React.ReactNode; supportEmail?: string;
}) {
  const compact = useWindowDimensions().width < 700;
  const [supportError, setSupportError] = useState('');
  const title = step === 'email' ? 'Quên mật khẩu?' : step === 'code' ? 'Xác minh email' : 'Đặt lại mật khẩu';
  const description = step === 'email' ? 'Nhập email tài khoản của bạn, chúng tôi sẽ gửi mã xác minh đến email này để bạn đặt lại mật khẩu.'
    : step === 'code' ? `Nhập mã xác minh đã gửi đến ${email}. Mã có hiệu lực trong 10 phút.` : 'Tạo mật khẩu mới để tiếp tục sử dụng tài khoản của bạn.';
  return <View style={[recoveryStyles.card, compact && recoveryStyles.stacked]}>
    <View style={[recoveryStyles.artPanel, compact && recoveryStyles.mobileArt]}>
      <Image source={recoveryArt} resizeMode="contain" accessibilityLabel="Ổ khóa đỏ và biểu tượng đặt lại mật khẩu" style={compact ? recoveryStyles.mobileImage : recoveryStyles.image} />
    </View>
    <View style={[recoveryStyles.panel, compact && recoveryStyles.mobilePanel]}>
      <Text accessibilityRole="header" style={[recoveryStyles.title, compact && recoveryStyles.mobileTitle]}>{title}</Text>
      <Text accessibilityLiveRegion="polite" style={recoveryStyles.description}>{description}</Text>
      <View style={recoveryStyles.form}>{children}</View>
      <View style={recoveryStyles.divider}><View style={recoveryStyles.line} /><Text style={recoveryStyles.or}>Hoặc</Text><View style={recoveryStyles.line} /></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Cần hỗ trợ? Liên hệ CSKH" accessibilityState={{ disabled: busy }} disabled={busy}
        onPress={() => { setSupportError(''); void Linking.openURL(`mailto:${supportEmail}?subject=${encodeURIComponent('Hỗ trợ khôi phục mật khẩu')}`).catch(() => setSupportError(`Vui lòng liên hệ ${supportEmail} để được hỗ trợ.`)); }}
        style={({ pressed }) => [recoveryStyles.support, { opacity: busy ? .5 : pressed ? .7 : 1 }]}>
        <Headphones size={17} color="#EF2637" /><Text style={recoveryStyles.supportText}>Cần hỗ trợ? Liên hệ CSKH</Text>
      </Pressable>
      {!!supportError && <Text accessibilityRole="alert" style={recoveryStyles.error}>{supportError}</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại đăng nhập" accessibilityState={{ disabled: busy }} disabled={busy} onPress={onBack}
        style={({ pressed }) => [recoveryStyles.back, { opacity: busy ? .5 : pressed ? .7 : 1 }]}>
        <ArrowLeft size={17} color="#E52535" /><Text style={recoveryStyles.backText}>Quay lại đăng nhập</Text>
      </Pressable>
    </View>
  </View>;
}

export function RecoveryField({ label, kind = 'email', ...props }: TextInputProps & { label: string; kind?: 'email' | 'code' | 'password' }) {
  const [focused, setFocused] = useState(false), [visible, setVisible] = useState(false);
  const Icon = kind === 'email' ? Mail : kind === 'code' ? ShieldCheck : LockKeyhole;
  return <View style={recoveryStyles.field}>
    <Text style={recoveryStyles.label}>{label}</Text>
    <View style={[recoveryStyles.inputRow, focused && recoveryStyles.focused, props.editable === false && { opacity: .65 }]}>
      <Icon size={18} color="#677382" />
      <TextInput {...props} accessibilityLabel={label} secureTextEntry={kind === 'password' && !visible} placeholderTextColor="#8B95A4"
        style={[recoveryStyles.input, kind === 'code' && recoveryStyles.codeInput, props.style]} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} />
      {kind === 'password' && <Pressable accessibilityRole="button" accessibilityLabel={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`} disabled={props.editable === false} onPress={() => setVisible(value => !value)} style={recoveryStyles.visibility}>
        {visible ? <Eye size={17} color="#677382" /> : <EyeOff size={17} color="#677382" />}
      </Pressable>}
    </View>
  </View>;
}

export function RecoverySubmit({ title, busy, onPress }: { title: string; busy: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={onPress}
    style={({ pressed }) => [recoveryStyles.submit, { opacity: busy ? .6 : pressed ? .85 : 1 }]}>
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Defs><LinearGradient id="recovery-action" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#FF3542" /><Stop offset="1" stopColor="#DB1429" /></LinearGradient></Defs>
      <Rect width="100%" height="100%" rx="9" fill="url(#recovery-action)" />
    </Svg>
    <View style={recoveryStyles.submitContent}><Send size={18} color="#FFFFFF" /><Text style={recoveryStyles.submitText}>{title}</Text></View>
  </Pressable>;
}

export const recoveryStyles = StyleSheet.create({
  scene: { flexGrow: 1, width: '100%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 40, backgroundColor: '#FBF7FC' },
  card: { width: '100%', maxWidth: 720, flexDirection: 'row', alignItems: 'stretch', backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#FFFFFF', overflow: 'hidden', boxShadow: '0 16px 48px rgba(91, 49, 75, 0.10)' },
  stacked: { maxWidth: 440, flexDirection: 'column', borderRadius: 20 },
  artPanel: { width: '38%', backgroundColor: '#FFF1F6', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, minHeight: 418 },
  mobileArt: { width: '100%', minHeight: 0, height: 152 },
  image: { width: '100%', maxWidth: 256, height: 256 }, mobileImage: { width: 180, height: 180 },
  panel: { flex: 1, minWidth: 0, paddingHorizontal: 32, paddingTop: 32, paddingBottom: 24 },
  mobilePanel: { flex: 0, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 18 },
  title: { fontFamily, fontSize: 28, lineHeight: 35, fontWeight: '800', letterSpacing: -.7, color: '#252930', marginBottom: 6 },
  mobileTitle: { fontSize: 25, lineHeight: 32 },
  description: { fontFamily, fontSize: 13, lineHeight: 20, color: '#626B79', marginBottom: 24 },
  form: { gap: 18 }, field: { gap: 6 }, label: { fontFamily, fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#20242A' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingLeft: 14, paddingRight: 10, borderRadius: 10, backgroundColor: '#EAF0FF', borderWidth: 1, borderColor: '#EAF0FF' },
  focused: { borderColor: '#F36C7A', backgroundColor: '#F0F4FF' },
  input: { fontFamily, flex: 1, minWidth: 0, minHeight: 42, paddingVertical: 10, paddingHorizontal: 0, color: '#252A33', fontSize: 14, lineHeight: 20 },
  codeInput: { letterSpacing: 5, fontWeight: '600' }, visibility: { minWidth: 32, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  submit: { minHeight: 44, borderRadius: 9, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#ED2437' },
  submitContent: { zIndex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  submitText: { fontFamily, color: '#FFFFFF', fontSize: 15, lineHeight: 22, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 18 }, line: { flex: 1, height: 1, backgroundColor: '#E9E9EF' }, or: { fontFamily, fontSize: 12, lineHeight: 16, color: '#848895' },
  support: { minHeight: 40, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: '#FF8793', borderRadius: 9, backgroundColor: '#FFF7F8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  supportText: { fontFamily, color: '#DF1D30', fontSize: 12, lineHeight: 18, fontWeight: '600', flexShrink: 1 },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8 }, backText: { fontFamily, fontSize: 12, lineHeight: 18, fontWeight: '600', color: '#DF1D30' },
  error: { fontFamily, color: '#CB2034', fontSize: 12, lineHeight: 18 }, hint: { fontFamily, fontSize: 12, lineHeight: 18, color: '#626B79' }, secondary: { minHeight: 40, alignItems: 'center', justifyContent: 'center' }, secondaryText: { fontFamily, color: '#D91D31', fontSize: 13, fontWeight: '600' },
});
