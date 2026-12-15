import { Platform } from 'react-native';

export async function signInGoogleNative(): Promise<string | null> {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!webClientId || Platform.OS === 'ios' && !iosClientId) throw new Error('Đăng nhập Google hiện chưa khả dụng.');
  const { GoogleOneTapSignIn, isSuccessResponse, isCancelledResponse } = await import('react-native-nitro-google-signin');
  GoogleOneTapSignIn.configure({ webClientId, iosClientId, offlineAccess: false, autoSelectOnSignIn: false });
  if (Platform.OS === 'android') await GoogleOneTapSignIn.checkPlayServices();
  const result = await GoogleOneTapSignIn.presentExplicitSignIn();
  if (isCancelledResponse(result)) return null;
  if (!isSuccessResponse(result) || !result.data.idToken) throw new Error('Không nhận được xác nhận từ Google. Vui lòng thử lại.');
  return result.data.idToken;
}
