import React, { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowLeft, LogIn, Mail, ShieldCheck, Store, UserRound, UserRoundPlus } from 'lucide-react-native';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthField } from '../components/auth/AuthField';
import { useSeller } from '../features/store';
import { splitRegistrationIdentifier, validateRecoveryEmail, validateRegistration } from '../features/auth-validation';
import { api } from '../services/api';
import { colors } from '../theme';

type Mode = 'login' | 'register' | 'forgot';

export default function AuthScreen() {
  const { login, error: sessionError } = useSeller();
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const sending = useRef(false);
  const compact = useWindowDimensions().width >= 1000;

  const changeMode = (next: Mode) => {
    if (sending.current) return;
    Keyboard.dismiss();
    setMode(next); setError(''); setNotice(''); setPassword(''); setConfirm('');
  };
  const edit = (setter: (value: string) => void) => (value: string) => { setter(value); setError(''); setNotice(''); };
  const submit = async () => {
    if (sending.current) return;
    const contact = splitRegistrationIdentifier(identifier);
    const validation = mode === 'register' ? validateRegistration({ name, ...contact, password, confirm })
      : mode === 'forgot' ? validateRecoveryEmail(email)
      : !identifier.trim() || !password ? 'Nhập email/số điện thoại và mật khẩu.' : null;
    if (validation) { setError(validation); setNotice(''); return; }
    sending.current = true; setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'login') {
        await login(identifier, password);
      } else if (mode === 'register') {
        await api.register({ fullName: name.trim(), ...contact, password });
        setIdentifier(identifier.trim()); setPassword(''); setConfirm(''); setMode('login');
        setNotice('Đăng ký thành công. Cửa hàng đã được tạo, bạn có thể đăng nhập để quản lý bán hàng.');
      } else {
        await api.forgotPassword(email);
        setNotice('Nếu email này có trong hệ thống, hướng dẫn đặt lại mật khẩu sẽ được gửi đến bạn. Vui lòng kiểm tra cả thư rác.');
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể gửi yêu cầu. Vui lòng thử lại.'); }
    finally { sending.current = false; setBusy(false); }
  };
  const submitLabel = mode === 'register' ? 'Tạo tài khoản' : mode === 'forgot' ? 'Gửi hướng dẫn đặt lại mật khẩu' : 'Đăng nhập';

  return <AuthLayout>
    <View style={styles.heading}>
      <Store size={32} color={colors.primaryAction} strokeWidth={2.5} />
      <Text accessibilityRole="header" style={styles.title}>BCOBCA Seller</Text>
      <Text accessibilityLiveRegion="polite" style={styles.subtitle}>{mode === 'forgot' ? 'Khôi phục mật khẩu tài khoản của bạn' : 'Đăng nhập hoặc tạo tài khoản để bắt đầu bán hàng'}</Text>
    </View>

    {mode !== 'forgot' ? <View accessibilityRole="tablist" accessibilityLabel="Tài khoản Seller" style={styles.tabs}>
      <Pressable accessibilityRole="tab" aria-selected={mode === 'login'} accessibilityState={{ selected: mode === 'login', disabled: busy }} disabled={busy} onPress={() => changeMode('login')} style={[styles.tab, !compact && { minHeight: 46 }, mode === 'login' && styles.activeTab]}>
        <LogIn size={17} color={mode === 'login' ? colors.surface : colors.muted} /><Text style={[styles.tabText, mode === 'login' && styles.activeText]}>Đăng nhập</Text>
      </Pressable>
      <Pressable accessibilityRole="tab" aria-selected={mode === 'register'} accessibilityState={{ selected: mode === 'register', disabled: busy }} disabled={busy} onPress={() => changeMode('register')} style={[styles.tab, !compact && { minHeight: 46 }, mode === 'register' && styles.activeTab]}>
        <UserRoundPlus size={17} color={mode === 'register' ? colors.surface : colors.muted} /><Text style={[styles.tabText, mode === 'register' && styles.activeText]}>Đăng ký</Text>
      </Pressable>
    </View> : <Pressable accessibilityRole="button" disabled={busy} onPress={() => changeMode('login')} style={styles.back}><ArrowLeft size={16} color={colors.primaryInk} /><Text style={styles.link}>Quay lại đăng nhập</Text></Pressable>}

    <View key={mode} style={styles.fields}>
      {mode === 'register' && <AuthField label="Họ và tên" placeholder="Nhập họ và tên của bạn" icon={<UserRound size={16} color={colors.muted} />} value={name} onChangeText={edit(setName)} autoComplete="name" maxLength={150} editable={!busy} />}
      {mode !== 'forgot' ? <AuthField label="Email hoặc số điện thoại" placeholder="Nhập email hoặc số điện thoại" icon={<Mail size={16} color={colors.muted} />} value={identifier} onChangeText={edit(setIdentifier)} autoCapitalize="none" autoCorrect={false} autoComplete="username" maxLength={255} editable={!busy} />
        : <AuthField label="Email tài khoản" placeholder="Nhập địa chỉ email" icon={<Mail size={16} color={colors.muted} />} value={email} onChangeText={edit(setEmail)} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" maxLength={255} editable={!busy} onSubmitEditing={() => void submit()} />}
      {mode !== 'forgot' && <AuthField label="Mật khẩu" placeholder={mode === 'register' ? 'Ít nhất 12 ký tự, có chữ hoa, thường và số' : 'Nhập mật khẩu'} password value={password} onChangeText={edit(setPassword)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} maxLength={128} editable={!busy} returnKeyType="go" onSubmitEditing={mode === 'login' ? () => void submit() : undefined} />}
      {mode === 'register' && <AuthField label="Xác nhận mật khẩu" placeholder="Nhập lại mật khẩu" password value={confirm} onChangeText={edit(setConfirm)} autoComplete="new-password" maxLength={128} editable={!busy} returnKeyType="go" onSubmitEditing={() => void submit()} />}
    </View>

    {mode === 'login' && <View style={styles.options}><View style={styles.safe}><ShieldCheck size={13} color={colors.muted} /><Text style={styles.safeText}>Bảo mật tài khoản</Text></View><Pressable accessibilityRole="button" disabled={busy} onPress={() => changeMode('forgot')} style={[styles.forgot, !compact && { minHeight: 44 }]}><Text style={styles.link}>Quên mật khẩu?</Text></Pressable></View>}
    {mode === 'register' && <Text style={styles.help}>Dùng email hoặc số điện thoại để đăng ký Seller. Cửa hàng sẽ được tạo cùng tài khoản của bạn.</Text>}
    {mode === 'forgot' && <Text style={styles.help}>Nhập email đã liên kết với tài khoản để nhận hướng dẫn khôi phục mật khẩu.</Text>}
    {!!(error || (mode === 'login' && sessionError)) && <Text accessibilityRole="alert" style={styles.error}>{error || sessionError}</Text>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={styles.success}>{notice}</Text>}
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => void submit()} style={({ pressed }) => [styles.submit, mode !== 'login' && { marginTop: 16 }, { opacity: busy || pressed ? 0.78 : 1 }]}>
      {busy && <ActivityIndicator size="small" color={colors.surface} />}<Text style={styles.submitText}>{busy ? 'Đang xử lý…' : submitLabel}</Text>
    </Pressable>

    {mode === 'login' && <>
      <View style={styles.divider}><View style={styles.line} /><Text style={styles.dividerText}>Hoặc đăng nhập bằng · Sắp có</Text><View style={styles.line} /></View>
      <View style={styles.socialRow}>
        <Pressable disabled accessibilityRole="button" accessibilityLabel="Đăng nhập Google, chưa hỗ trợ" accessibilityState={{ disabled: true }} style={styles.social}><Text style={styles.google}>G</Text><Text style={styles.socialText}>Google</Text></Pressable>
      </View>
    </>}
  </AuthLayout>;
}

const styles = StyleSheet.create({
  heading: { alignItems: 'center', gap: 3 },
  title: { fontSize: 23, lineHeight: 28, fontWeight: '700', color: '#111319', letterSpacing: -0.5 },
  subtitle: { fontSize: 12, lineHeight: 16, textAlign: 'center', color: colors.muted },
  tabs: { flexDirection: 'row', backgroundColor: '#F0F1F5', borderRadius: 8, marginTop: 18, marginBottom: 16 },
  tab: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 8 },
  activeTab: { backgroundColor: colors.primaryAction },
  tabText: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.text },
  activeText: { color: colors.surface },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, marginBottom: 8 },
  fields: { gap: 12 },
  options: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 36 },
  safe: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  safeText: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  forgot: { minHeight: 32, justifyContent: 'center' },
  link: { fontSize: 11, lineHeight: 18, color: colors.primaryInk, fontWeight: '500' },
  help: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 12 },
  error: { color: '#B52D29', backgroundColor: '#FFF0EF', padding: 10, borderRadius: 6, fontSize: 12, lineHeight: 18, marginBottom: 12, marginTop: 8 },
  success: { color: colors.green, backgroundColor: colors.greenSoft, padding: 12, borderRadius: 6, fontSize: 12, lineHeight: 19, marginTop: 12, marginBottom: 12 },
  submit: { flexDirection: 'row', gap: 8, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryAction, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  submitText: { fontSize: 13, lineHeight: 20, color: colors.surface, fontWeight: '700', textAlign: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, marginBottom: 12 },
  line: { flex: 1, height: 1, backgroundColor: '#E6E8ED' },
  dividerText: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  socialRow: { flexDirection: 'row', gap: 12 },
  social: { flex: 1, minHeight: 38, borderWidth: 1, borderColor: '#DFE2EA', borderRadius: 7, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, opacity: 0.65 },
  google: { color: '#4285F4', fontSize: 20, lineHeight: 24, fontWeight: '800' },
  socialText: { color: colors.text, fontSize: 12, lineHeight: 18, fontWeight: '600' },
});
