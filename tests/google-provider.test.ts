import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { signInGoogleNative } from '../src/components/auth/google-provider.native';
const state = vi.hoisted(() => ({ os: 'android', configure: vi.fn(), services: vi.fn(async () => {}), signIn: vi.fn(async () => ({ type: 'success', data: { idToken: 'verified-by-server' } })) }));
vi.mock('react-native', () => ({ Platform: { get OS() { return state.os; } } }));
vi.mock('react-native-nitro-google-signin', () => ({ GoogleOneTapSignIn: { configure: state.configure, checkPlayServices: state.services, presentExplicitSignIn: state.signIn }, isSuccessResponse: (v: { type: string }) => v.type === 'success', isCancelledResponse: (v: { type: string }) => v.type === 'cancelled' }));
beforeEach(() => { vi.clearAllMocks(); state.os = 'android'; vi.stubEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID', 'web-client'); vi.stubEnv('EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID', 'ios-client'); state.signIn.mockResolvedValue({ type: 'success', data: { idToken: 'verified-by-server' } }); });
afterEach(() => vi.unstubAllEnvs());
it('uses Android Credential Manager with the server web audience and checks Play Services', async () => {
  await expect(signInGoogleNative()).resolves.toBe('verified-by-server');
  expect(state.services).toHaveBeenCalledOnce();
  expect(state.configure).toHaveBeenCalledWith(expect.objectContaining({ webClientId: 'web-client', offlineAccess: false }));
});
it('uses the iOS client without requiring Android Play Services', async () => {
  state.os = 'ios'; await signInGoogleNative();
  expect(state.services).not.toHaveBeenCalled(); expect(state.configure).toHaveBeenCalledWith(expect.objectContaining({ iosClientId: 'ios-client' }));
});
it('treats provider cancellation as cancellation, never an authenticated account', async () => {
  state.signIn.mockResolvedValue({ type: 'cancelled', data: { idToken: '' } });
  await expect(signInGoogleNative()).resolves.toBeNull();
});
it('fails closed when configuration is missing or Google returns no ID token', async () => {
  vi.stubEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID', '');
  await expect(signInGoogleNative()).rejects.toThrow('chưa khả dụng'); expect(state.signIn).not.toHaveBeenCalled();
  vi.stubEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID', 'web-client'); state.signIn.mockResolvedValue({ type: 'success', data: { idToken: '' } });
  await expect(signInGoogleNative()).rejects.toThrow('Không nhận được');
});
