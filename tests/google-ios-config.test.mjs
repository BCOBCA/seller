import { createRequire } from 'node:module';
import { expect, it } from 'vitest';
const require = createRequire(import.meta.url);
const { patchAppDelegate } = require('../plugins/with-google-signin-ios.cjs');
const config = require('../app.config.js');
it('adds Google URL handling while preserving the existing React Native deep-link handler', () => {
  const source = `import Expo
class AppDelegate: ExpoAppDelegate {
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    return super.application(app, open: url, options: options) || RCTLinkingManager.application(app, open: url, options: options)
  }
}`;
  const result = patchAppDelegate(source);
  expect(result).toContain('import GoogleSignIn');
  expect(result).toContain('if GIDSignIn.sharedInstance.handle(url) { return true }');
  expect(result).toContain('RCTLinkingManager.application');
  expect(patchAppDelegate(result)).toBe(result);
});
it('adds a missing URL override inside AppDelegate without editing other delegate classes', () => {
  const result = patchAppDelegate('import Expo\nclass AppDelegate: ExpoAppDelegate {\n}\nclass ReactNativeDelegate: ExpoReactNativeFactoryDelegate {\n}');
  expect(result.indexOf('GIDSignIn.sharedInstance.handle')).toBeLessThan(result.indexOf('class ReactNativeDelegate'));
  expect(result).toContain('return super.application(app, open: url, options: options)');
});
it('refuses to silently overwrite unsupported custom URL handlers', () => {
  expect(() => patchAppDelegate('class AppDelegate { func application(open url: URL) {} }')).toThrow('Review');
});
it('preserves existing Expo settings and configures the reversed iOS scheme only when an ID is set', () => {
  const old = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  try {
    delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    const base = { scheme: 'existing', plugins: ['expo-router'] };
    expect(config({ config: base })).toBe(base);
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = '123-test.apps.googleusercontent.com';
    const result = config({ config: base });
    expect(result.scheme).toBe('existing'); expect(result.plugins).toContain('expo-router');
    expect(result.plugins).toContainEqual(['react-native-nitro-google-signin', { iosUrlScheme: 'com.googleusercontent.apps.123-test' }]);
    expect(result.plugins).toContain('./plugins/with-google-signin-ios.cjs');
  } finally { if (old === undefined) delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID; else process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = old; }
});
