# Google login

Seller supports web Google Identity Services and native Android/iOS sign-in through the existing seller session and store loader. A new Google account follows seller registration/provisioning. Existing accounts preserve roles and store ownership; existing Customers use the current onboarding flow. Matching existing email requires the existing password once.

Setup: set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and, for iOS builds, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` in the local/deployment environment, configure Google Cloud clients and restart/rebuild. Android package/iOS bundle: `com.bcobca.seller`. Use this app's Web client ID for the server audience and its iOS client ID for native config. Register Android SHA-1 certificates. Never put a client secret in the app.

The backend requires its exact Google audience allowlist and the Google account identity migration. Full setup is in the sibling backend's `docs/handoffs/google-login-fe-seller.md`.

`app.config.js` preserves current settings and conditionally adds the reversed iOS client URL scheme and URL callback. The Swift patch is idempotent and retains existing React Native deep links. Re-run prebuild and rebuild after configuring IDs. Native SDK needs a native development/release build, not Expo Go.

Validation: 350 Seller tests pass; typecheck/lint pass; web/Android/iOS bundle exports pass. Browser provider simulation covers linking, wrong password, duplicate callbacks, cancel, keyboard access and 320–1440px. Actual Google/device login still requires configured client IDs and builds.
