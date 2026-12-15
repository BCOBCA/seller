import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GoogleIdentityButton } from '../src/components/auth/GoogleIdentityButton.web';
const state = vi.hoisted(() => ({ effects: [] as (() => (() => void) | undefined)[], initialize: vi.fn(), render: vi.fn(), host: {} }));
vi.mock('react', async original => {
  const actual = await original<typeof import('react')>();
  return { ...actual, useEffect: (effect: typeof state.effects[number]) => { state.effects.push(effect); }, useRef: (value: unknown) => value === null ? { current: state.host } : actual.useRef(value) };
});
vi.mock('react-native', () => ({ View: 'div', Text: 'span', Pressable: 'button', useWindowDimensions: () => ({ width: 320 }) }));
beforeEach(() => { vi.clearAllMocks(); state.effects = []; vi.stubEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID', 'web-client'); vi.stubGlobal('window', { google: { accounts: { id: { initialize: state.initialize, renderButton: state.render } } } }); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
const props = () => ({ onToken: vi.fn(async () => {}), onError: vi.fn(), onBusyChange: vi.fn() });
it('renders the official Google button and submits only the issued ID token', async () => {
  const p = props(); renderToStaticMarkup(<GoogleIdentityButton {...p} />); const stop = state.effects.at(-1)!(); await Promise.resolve();
  expect(state.render).toHaveBeenCalledWith(state.host, expect.objectContaining({ theme: 'outline', locale: 'vi' }));
  const options = state.initialize.mock.calls[0][0]; options.callback({ credential: 'google-id-token' });
  expect(p.onToken).toHaveBeenCalledWith('google-id-token');
  stop?.(); options.callback({ credential: 'after-unmount' }); expect(p.onToken).toHaveBeenCalledTimes(1);
});
it('ignores provider callbacks while another login is busy', async () => {
  const p = props(); renderToStaticMarkup(<GoogleIdentityButton {...p} disabled />); state.effects.at(-1)!(); await Promise.resolve();
  state.initialize.mock.calls[0][0].callback({ credential: 'google-id-token' }); expect(p.onToken).not.toHaveBeenCalled();
});
it('keeps the app usable with an unavailable Google configuration', () => {
  vi.stubEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID', '');
  const html = renderToStaticMarkup(<GoogleIdentityButton {...props()} />);
  expect(html).toContain('Đăng nhập bằng Google'); expect(html).toContain('disabled=""'); expect(state.initialize).not.toHaveBeenCalled();
});
