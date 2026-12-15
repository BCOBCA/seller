import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import type { GoogleIdentityButtonProps } from './GoogleIdentityButton';

type GoogleApi = { accounts: { id: {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void; auto_select: boolean }) => void;
  renderButton: (element: HTMLElement, options: { type: string; theme: string; size: string; text: string; width: number; locale: string }) => void;
} } };
let sdk: Promise<GoogleApi> | undefined;
function loadGoogle(): Promise<GoogleApi> {
  const read = () => (window as unknown as { google?: GoogleApi }).google;
  if (read()?.accounts?.id) return Promise.resolve(read()!);
  sdk ??= new Promise<GoogleApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client'; script.async = true;
    const timeout = setTimeout(() => { script.remove(); sdk = undefined; reject(new Error('Google unavailable')); }, 15000);
    script.onload = () => { clearTimeout(timeout); const api = read(); if (api?.accounts?.id) resolve(api); else { sdk = undefined; reject(new Error('Google unavailable')); } };
    script.onerror = () => { clearTimeout(timeout); script.remove(); sdk = undefined; reject(new Error('Google unavailable')); };
    document.head.appendChild(script);
  });
  return sdk;
}
export function GoogleIdentityButton(props: GoogleIdentityButtonProps) {
  const { width } = useWindowDimensions();
  const buttonWidth = Math.max(200, Math.min(260, width - 80));
  const host = useRef<ComponentRef<typeof View>>(null), latest = useRef(props);
  useEffect(() => { latest.current = props; }, [props]);
  const [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  useEffect(() => {
    if (!clientId) return;
    let active = true;
    void loadGoogle().then(api => {
      if (!active || !host.current) return;
      api.accounts.id.initialize({ client_id: clientId, auto_select: false, callback: response => {
        if (active && !latest.current.disabled && response.credential) void latest.current.onToken(response.credential);
      } });
      api.accounts.id.renderButton(host.current as unknown as HTMLElement, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', width: buttonWidth, locale: 'vi' });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [clientId, attempt, buttonWidth]);
  if (!clientId || failed) return <Pressable accessibilityRole="button" accessibilityLabel={failed ? 'Thử lại đăng nhập Google' : 'Đăng nhập bằng Google'} disabled={!clientId || props.disabled} onPress={() => { setFailed(false); setAttempt(value => value + 1); }}
    style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#DADCE0', borderRadius: 6, opacity: !clientId || props.disabled ? .5 : 1 }}>
    <Text style={{ color: '#3C4043', fontSize: 14 }}>{failed ? 'Thử lại đăng nhập Google' : 'Đăng nhập bằng Google'}</Text>
  </Pressable>;
  return <View pointerEvents={props.disabled ? 'none' : 'auto'} style={{ alignItems: 'center', minHeight: 44, opacity: props.disabled ? .5 : 1 }}><View ref={host} /></View>;
}
