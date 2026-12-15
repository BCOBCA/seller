# Seller password recovery by email code

`Quên mật khẩu?` opens email -> verification code -> new password + confirmation inside the existing AuthLayout. Success clears the recovery inputs, prefills the login email and shows a success notice on the login screen. Back/cancel disposes the in-memory reset grant. Wrong/expired codes, unknown email, API errors and password mismatch cannot advance the flow. Duplicate requests and late unmount responses are guarded.

Files: `src/features/password-recovery.ts`, `src/components/auth/PasswordRecoveryForm.tsx`, AuthScreen, public auth-path allowlist and recovery tests. Buyer FE has a matching flow in its separate repository.

Validation: all 363 tests, TypeScript and ESLint pass. Isolated mobile browser with synthetic API covers unregistered email, wrong code, mismatch (zero reset requests), success (one reset request) and return to login with an empty password. No inspected form overflow.

Backend must apply `20261215021425_AddPasswordRecoveryAttempts` and configure the default Resend provider with a sending API key and verified domain before real delivery. See sibling `backend/docs/handoffs/password-recovery-code.md`. No actual email/native-device test or deployment performed. Existing Google login/logout work was preserved.
