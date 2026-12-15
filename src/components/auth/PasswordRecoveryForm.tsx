import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text } from 'react-native';
import { PasswordRecoveryFlow, type PasswordRecoveryState } from '../../features/password-recovery';
import { api } from '../../services/api';
import { PasswordRecoveryCard, RecoveryField, RecoverySubmit, recoveryStyles as s } from './PasswordRecoveryCard';

export function PasswordRecoveryForm({ onBack, onComplete }: { onBack: () => void; onComplete: (email: string) => void }) {
  const [view, setView] = useState<PasswordRecoveryState>({ step: 'email', email: '', challengeId: '', expiresAt: '', busy: false, error: '' });
  const [flow] = useState(() => new PasswordRecoveryFlow((path, input) => api.post(path, input), setView));
  const [email, setEmail] = useState(''), [code, setCode] = useState('');
  const [password, setPassword] = useState(''), [confirm, setConfirm] = useState('');
  useEffect(() => () => flow.dispose(), [flow]);
  const submit = async () => {
    if (view.step === 'email') await flow.requestCode(email);
    else if (view.step === 'code') { if (await flow.verifyCode(code)) setCode(''); }
    else if (await flow.complete(password, confirm)) { setPassword(''); setConfirm(''); setCode(''); onComplete(view.email); }
  };
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#FBF7FC' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scene}>
    <PasswordRecoveryCard step={view.step} email={view.email} busy={view.busy} onBack={onBack}>
    {view.step === 'email' && <RecoveryField label="Email tài khoản" value={email} onChangeText={setEmail} placeholder="Nhập email đã đăng ký" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" maxLength={255} editable={!view.busy} returnKeyType="go" onSubmitEditing={() => void submit()} />}
    {view.step === 'code' && <RecoveryField kind="code" label="Mã xác minh" value={code} onChangeText={setCode} placeholder="Nhập mã 6 chữ số" keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} editable={!view.busy} returnKeyType="go" onSubmitEditing={() => void submit()} />}
    {view.step === 'password' && <>
      <RecoveryField kind="password" label="Mật khẩu mới" value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="new-password" maxLength={128} editable={!view.busy} />
      <Text style={s.hint}>12–128 ký tự, có chữ hoa, chữ thường và số.</Text>
      <RecoveryField kind="password" label="Xác nhận mật khẩu mới" value={confirm} onChangeText={setConfirm} autoCapitalize="none" autoComplete="new-password" maxLength={128} editable={!view.busy} returnKeyType="go" onSubmitEditing={() => void submit()} />
    </>}
    {!!view.error && <Text accessibilityRole="alert" style={s.error}>{view.error}</Text>}
    <RecoverySubmit title={view.busy ? 'Đang xử lý…' : view.step === 'password' ? 'Đổi mật khẩu' : view.step === 'email' ? 'Gửi đi' : 'Tiếp tục'} busy={view.busy} onPress={() => void submit()} />
    {view.step === 'code' && <Pressable accessibilityRole="button" disabled={view.busy} style={s.secondary} onPress={() => { setCode(''); void flow.requestCode(view.email); }}><Text style={s.secondaryText}>Gửi lại mã</Text></Pressable>}
    {view.step !== 'email' && <Pressable accessibilityRole="button" disabled={view.busy} style={s.secondary} onPress={() => { setCode(''); setPassword(''); setConfirm(''); flow.restart(); }}><Text style={s.secondaryText}>Nhập lại email</Text></Pressable>}
    </PasswordRecoveryCard>
  </ScrollView></KeyboardAvoidingView>;
}
