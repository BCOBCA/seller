# Settings logout

## Behavior
- Settings ends with an accessible `Đăng xuất` button; duplicate taps are ignored while logout is pending.
- Provider immediately resets user, stores, selected store, products, orders, summary, errors and onboarding state. SellerGate unmounts protected screens and their drafts/chat/profile state. Unread notification state resets when the account changes or signs out; notification polling cleans up.
- SellerApi removes access/native refresh credentials, expiry/retry/in-flight session references, increments its generation and aborts outstanding requests. Late responses cannot restore the prior account.
- Existing backend logout revokes the refresh family and expires web cookies. Offline/server failure still leaves the app locally signed out and reports unsuccessful server revocation honestly.
- Web stores only `bcobca-seller-signed-out=1`, with no account data or credentials. It prevents cookie restoration after reload even when server logout fails; only a successful explicit password/Google login clears it. Unrelated origin preferences remain untouched. Native credentials already live only in memory.

## Validation
- Red tests first reproduced missing cancellation, cookie restoration after failed logout, and missing settings action.
- All 357 tests / 55 files pass; TypeScript and ESLint pass.
- Isolated browser at port 8093 with synthetic API responses: settings action on desktop and 390px mobile; successful logout; offline logout aborts polling and removes protected navigation; reload makes zero API/session requests and stays signed out; explicit password login works again. No horizontal overflow or browser console errors/warnings.
- Real server revocation and native device acceptance were not exercised. Browser storage restrictions limit persistent sign-out protection to the current in-memory instance. No server business records or Google account are deleted.

## Scope
No dependencies or backend changes. Existing uncommitted Google login work was preserved; no commit or deployment performed.
