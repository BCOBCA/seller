# Seller wallet, withdrawal and returns

- Commit checkpoint: all 301 tests, typecheck, lint and web export passed. The order-detail cancellation regression now covers both UNPAID and PAID pending orders, and rejects shipping/ready/refunded states; actual cancellation/refund eligibility remains enforced by the backend.

- Settings → Wallet → Withdrawals. Wallet values are server-owned ledger balances; require protection expiry, confirmed customer payment and no dispute. GHN remittance does not block credit or withdrawal from available funds. Legacy discounted orders can show FINANCE_REVIEW until admin checks subsidy/original fee evidence.
- Wallet removes the waiting-for-platform-cash card/filter and states the independent 7-day credit rule. Backend retains waitingFundsBalance as zero for compatibility. See `backend/docs/handoffs/settlement-independent-of-remittance.md` in the workspace for implementation and verification.
- Shop withdrawals use finance-settings revision and Idempotency-Key, encrypted beneficiary snapshot, atomic hold and exactly-once release on rejection/failure. Per-order payout API is disabled.
- Return list opens ReturnRequestDetailScreen for 24h acceptance/escalation, return receipt/inspection, evidence and history. Physical receipt does not itself refund cash.
- DELIVERED and RETURNED map separately from COMPLETED; partial refunds recognized in order payment/print views. Navigation routes withdrawals and return-request/[id].
- Verified: 301 tests, TypeScript, lint, web export; Chrome wallet responsive/filter/error retry and withdrawal form submission. Full audit in backend/docs/handoffs/marketplace-finance.md.
