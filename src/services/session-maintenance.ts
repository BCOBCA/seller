import { AppState, Platform } from 'react-native';

export function maintainSellerSession(check: () => Promise<void>): () => void {
  let active = Platform.OS === 'web' || AppState.currentState === 'active';
  let running = false;
  let stopped = false;
  const wake = () => {
    if (stopped || running || !active) return;
    if (Platform.OS === 'web' && (document.visibilityState === 'hidden' || navigator.onLine === false)) return;
    running = true;
    void check().catch(() => { /* The API publishes definitive expiry; transient errors retry on later activity. */ }).finally(() => { running = false; });
  };
  const timer = setInterval(wake, 30000);
  if (Platform.OS === 'web') {
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);
    return () => {
      stopped = true; clearInterval(timer); document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake); window.removeEventListener('online', wake);
    };
  }
  const subscription = AppState.addEventListener('change', value => { active = value === 'active'; wake(); });
  return () => { stopped = true; clearInterval(timer); subscription.remove(); };
}
