import { useRef } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import { signInGoogleNative } from './google-provider.native';

export type GoogleIdentityButtonProps = {
  disabled?: boolean;
  onToken: (token: string) => Promise<void>;
  onError: (message: string) => void;
  onBusyChange: (busy: boolean) => void;
};
export function GoogleIdentityButton({ disabled, onToken, onError, onBusyChange }: GoogleIdentityButtonProps) {
  const pending = useRef(false);
  const configured = !!process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID && (Platform.OS !== 'ios' || !!process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);
  const login = async () => {
    if (pending.current || disabled || !configured) return;
    pending.current = true; onBusyChange(true);
    try { const token = await signInGoogleNative(); if (token) await onToken(token); }
    catch { onError('Không thể đăng nhập Google. Vui lòng thử lại hoặc đăng nhập bằng mật khẩu.'); }
    finally { pending.current = false; onBusyChange(false); }
  };
  return <Pressable accessibilityRole="button" accessibilityLabel="Đăng nhập bằng Google" accessibilityState={{ disabled: disabled || !configured }} disabled={disabled || !configured} onPress={() => void login()}
    style={{ minHeight: 44, paddingHorizontal: 14, borderWidth: 1, borderColor: '#DADCE0', borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', opacity: disabled || !configured ? .5 : 1 }}>
    <Text style={{ fontSize: 14, color: '#3C4043', fontWeight: '500' }}>Đăng nhập bằng Google</Text>
  </Pressable>;
}
