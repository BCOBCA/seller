# Seller voucher detail redesign

Match the supplied reference with the existing React Native theme and real API data: header actions, compact customer-style pink voucher card, four metrics, information table, validity panel, management timeline and usage history/empty state. The voucher card uses the supplied customer card appearance (shop badge, dashed edge, benefit and minimum) with no claim button or gift illustration. Use two columns on desktop and one on narrow screens. Include existing description, selected product names, percentage caps and disable reason.

Preserve seller/store scoping, edit eligibility, duplicate navigation, early-end confirmation/reason validation, request guards, errors/retry and usage pagination. Code copy uses the existing web clipboard pattern with feedback and selectable fallback text. Do not add dependencies or change the API/schema.

Implementation: add regression coverage for sections/data/actions/states; implement presentational panels and a customer-style read-only voucher preview; connect the existing controller; inspect desktop/mobile browser output and verify key actions.

Use TypeScript, theme tokens, StyleSheet and existing lucide icons. Files: VoucherDetailScreen controller, components/vouchers/VoucherDetailView and supporting styles/preview; tests/voucher-detail.test.tsx. Verify from seller: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Preserve unrelated worktree changes.
