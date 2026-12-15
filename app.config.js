module.exports = ({ config }) => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!iosClientId) return config;
  if (!iosClientId.endsWith('.apps.googleusercontent.com')) throw new Error('Invalid Google iOS client ID');
  return { ...config, plugins: [...(config.plugins || []), ['react-native-nitro-google-signin', { iosUrlScheme: iosClientId.split('.').reverse().join('.') }], './plugins/with-google-signin-ios.cjs'] };
};
