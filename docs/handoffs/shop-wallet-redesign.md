# Shop wallet redesign

- Updated `WalletScreen.tsx`; new presentation components `WalletBalances` and `WalletReceipt` under `src/components/wallet/`.
- Reference layout: red available balance with withdrawal shortcut and SVG wallet, cream pending balance/calendar, compact expandable policy, red active status tab, aligned order receipts and pagination.
- Preserved the existing three secondary figures and their plain container exactly: reserved withdrawals, paid withdrawals, disputed balance. No added statistics. Conditional debt/offset information remains visible.
- Finance endpoint, server amounts, status filters, page size, refresh and order/withdrawal routes remain unchanged. No unsupported search/date/category controls introduced.
- Verified TypeScript, repository lint, three existing wallet tests, clean diff. Isolated local Metro preview used fixture funds to inspect desktop and 390px mobile; no horizontal page overflow. Corrected mobile receipt flex basis after visual inspection. Desktop policy expand/collapse and filter-to-empty state checked; order shortcut checked in preview. Browser console had no warnings/errors.
- Preview lives outside the repository at `.local/shop-wallet-preview`; it replaces shop/finance/router dependencies with fixtures. No real transaction, backend change or deployment.
