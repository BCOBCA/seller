# Seller settings logout

## Objective and acceptance
- Add an accessible `Đăng xuất` button at the end of settings, using existing card/button styling.
- Immediately remove seller credentials and all account/store/product/order/summary/notification state; protected screens unmount.
- Abort outstanding API requests and reject late responses so old data cannot repopulate the app.
- Revoke the backend session. Failed/offline logout still clears local state and prevents web cookie restoration after reload until explicit successful login.
- Clear only seller session data. Server business records and the user's Google account remain intact.

## Structure and conventions
React Native / Expo 58 / TypeScript. Reuse `SellerApi.clear()`, provider generation guards and `SellerGate`; no dependencies or backend changes.
Example: `await api.logout()`; retain localized Vietnamese messages and existing compact styles.

## Ordered tasks and verification
1. Add failing API and settings tests for cancellation, native credential erasure, failed logout/reload and successful password/Google re-entry.
2. Extend API session cleanup, reset provider/onboarding/unread state and add the settings button.
3. Run `npm.cmd test -- --maxWorkers=2`, `npm.cmd run typecheck`, `npm.cmd run lint`; exercise settings/logout in an isolated browser with synthetic API responses.
4. Record results and limits in `docs/handoffs/settings-logout.md`.

## Boundaries
Always preserve unrelated in-progress Google login changes and invalidate stale async work. Do not log tokens, delete server records, clear unrelated origin storage, add packages or auto-commit.
Web retains a non-sensitive signed-out marker only; session credentials are never persisted by SellerApi. If browser storage is unavailable, the marker can only protect the current in-memory instance.
