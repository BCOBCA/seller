# Seller vouchers

- Dashboard “Tạo khuyến mãi” now opens `/vouchers`; no placeholder. Routes `/voucher/new` and `/voucher/[id]` handle create/edit/copy/detail/end.
- `features/vouchers.ts` defines response parsers, draft validation, UTC+7 date conversion and status/action labels. Dates accept `YYYY-MM-DD HH:mm`. Percent cap and selected product validation are inline. Existing dependencies only.
- `useVoucherResource` cancels stale result updates and uses focus refresh; route children are keyed by account/store/source ID. Save/disable use pending refs and unmount guards. Switching stores cannot expose or submit the previous store's voucher.
- SellerVoucherCard follows buyer OfferCard's pink background, ticket border, red icon/action. Shows status, value/conditions, dates, scope and usage, with actions depending on backend CanEdit/state. Same card renders the form preview.
- Form uses current shop products (image/name/price/search/checkbox), whole-shop or selected scope, start/end dates, limits and preview. Copy changes code/time, preserving other conditions. Published/claimed vouchers cannot be edited. End requires a reason and explicit confirmation.
- API is `/seller/stores/{id}/vouchers`; lists include aggregate statistics and pagination. Errors/retry/empty/loading states are explicit. No hardcoded production data.
- Backend migration adds fields to existing Vouchers/AuditLogs only. Apply it and restart API before using these routes. See backend/docs/handoffs/seller-vouchers.md for endpoint and deployment details.
- Browser QA: actual HTTP create/selected-product/disable flow, desktop ticket cards and 390px layout (no horizontal overflow). Fixture API/database and preview servers were isolated and removed after QA. Existing seller review edits preserved.
- Final validation: 264 seller tests, TypeScript and lint passed. See backend handoff for 24 passing backend regressions and deployment prerequisites.
