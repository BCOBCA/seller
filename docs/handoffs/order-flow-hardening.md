# Order-flow seller integration — 12 December 2026

- Maps backend `DELIVERY_FAILED` to `delivery_failed` with a readable order/history label. This is a verified incident outcome before successful delivery, not a returned/delivered order.
- Backend handles incident inventory write-off and refund money independently; unallocated PayOS refunds stay private from the shop.
- Verified by 337 tests, TypeScript, ESLint and web export. Requires the matching backend flow and migration; no production database was changed.
