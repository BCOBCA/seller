# Single account role compatibility

- Backend uses Accounts.Role as its only account role. Login/refresh keep the existing user envelope with roles as a single-element array.
- Seller session transport uses user identity; seller APIs authorize owned active stores. A Customer account can still onboard to Seller; Admin/SuperAdmin store owners retain their role on onboarding.
- Added login/refresh/store-access regression coverage for single Seller/Admin/SuperAdmin profiles. No changes to the seller UI or session contract required.
- Verification: 39 session/API/lifecycle tests pass; TypeScript and ESLint pass.
- Deploy the matching backend before dropping AccountRoles. Migration revokes legacy sessions, so users must sign in again.
