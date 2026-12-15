import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { PasswordRecoveryCard, RecoverySubmit } from '../src/components/auth/PasswordRecoveryCard';

const state = vi.hoisted(() => ({ width: 1280, actions: {} as Record<string, () => void>, openURL: vi.fn(async () => {}) }));
vi.mock('react-native', () => ({
  View: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
  Image: ({ accessibilityLabel }: { accessibilityLabel: string }) => <img alt={accessibilityLabel} />,
  TextInput: 'input', Platform: { OS: 'web' }, Linking: { openURL: state.openURL }, StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {} },
  useWindowDimensions: () => ({ width: state.width }),
  Pressable: ({ children, onPress, accessibilityLabel, disabled }: { children?: React.ReactNode; onPress: () => void; accessibilityLabel?: string; disabled?: boolean }) => {
    if (accessibilityLabel) state.actions[accessibilityLabel] = onPress;
    return <button disabled={disabled} aria-label={accessibilityLabel}>{children}</button>;
  },
}));
vi.mock('lucide-react-native', () => Object.fromEntries(['ArrowLeft','Eye','EyeOff','Headphones','LockKeyhole','Mail','Send','ShieldCheck'].map(name => [name, () => null])));
vi.mock('react-native-svg', () => ({ default: () => null, Defs: () => null, LinearGradient: () => null, Rect: () => null, Stop: () => null }));
beforeEach(() => { state.actions = {}; state.width = 1280; vi.clearAllMocks(); });

it('opens the established support contact and preserves back-to-login', async () => {
  const back = vi.fn();
  const html = renderToStaticMarkup(<PasswordRecoveryCard step="email" email="" busy={false} onBack={back}><RecoverySubmit title="Gửi đi" busy={false} onPress={() => {}} /></PasswordRecoveryCard>);
  expect(html).toContain('Quên mật khẩu?'); expect(html).toContain('Ổ khóa đỏ'); expect(html).toContain('Gửi đi');
  state.actions['Cần hỗ trợ? Liên hệ CSKH']();
  await Promise.resolve();
  expect(state.openURL).toHaveBeenCalledWith(expect.stringContaining('mailto:mxh@baochi.online?subject='));
  state.actions['Quay lại đăng nhập'](); expect(back).toHaveBeenCalledOnce();
});

it.each([320,768,1440])('retains verification context and disabled controls at width %s', width => {
  state.width = width;
  const html = renderToStaticMarkup(<PasswordRecoveryCard step="code" email="buyer@example.test" busy onBack={() => {}}><RecoverySubmit title="Đang xử lý…" busy onPress={() => {}} /></PasswordRecoveryCard>);
  expect(html).toContain('Xác minh email'); expect(html).toContain('buyer@example.test'); expect(html).toContain('disabled=""');
});
