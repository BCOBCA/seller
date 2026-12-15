import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { GoogleIdentityButton } from './GoogleIdentityButton';

export function GoogleLoginPanel({ disabled, onCredential, onBusyChange }: {
  disabled?: boolean; onCredential: (token: string, password?: string) => Promise<boolean>; onBusyChange: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false), [linking, setLinking] = useState(false), [password, setPassword] = useState(''), [error, setError] = useState('');
  const token = useRef<string | null>(null), pending = useRef(false);
  const changeBusy = (value: boolean) => { setBusy(value); onBusyChange(value); };
  const authenticate = async (idToken: string, existingPassword?: string) => {
    if (pending.current || disabled) return;
    pending.current = true; changeBusy(true); setError('');
    try {
      if (await onCredential(idToken, existingPassword)) { token.current = null; setLinking(false); setPassword(''); }
      else { token.current = idToken; setLinking(true); }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể đăng nhập Google. Vui lòng thử lại.'); }
    finally { pending.current = false; changeBusy(false); }
  };
  return <View style={{ gap: 10, marginTop: 14 }}>
    <GoogleIdentityButton disabled={disabled || busy} onToken={authenticate} onError={setError} onBusyChange={changeBusy} />
    {linking && <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 12, lineHeight: 18, color: '#55565E' }}>Email này đã có tài khoản. Nhập mật khẩu hiện tại để liên kết Google một lần.</Text>
      <TextInput accessibilityLabel="Mật khẩu tài khoản hiện tại" placeholder="Mật khẩu tài khoản hiện tại" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" editable={!disabled && !busy} maxLength={128}
        style={{ minHeight: 44, paddingHorizontal: 12, borderWidth: 1, borderColor: '#DADCE0', borderRadius: 6, color: '#222222' }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Liên kết Google và đăng nhập" disabled={disabled || busy || !password} onPress={() => { if (token.current) void authenticate(token.current, password); }} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', opacity: disabled || busy || !password ? .5 : 1 }}>
        <Text style={{ color: '#B62126', fontSize: 13, fontWeight: '600' }}>{busy ? 'Đang xử lý…' : 'Liên kết Google và đăng nhập'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Hủy liên kết Google" disabled={busy} onPress={() => { token.current = null; setLinking(false); setPassword(''); setError(''); }} style={{ minHeight: 36, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 12, color: '#55565E' }}>Hủy liên kết</Text></Pressable>
    </View>}
    {!!error && <Text accessibilityRole="alert" style={{ fontSize: 12, lineHeight: 18, color: '#BA2835' }}>{error}</Text>}
  </View>;
}
