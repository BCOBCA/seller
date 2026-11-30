# Shop wallet and returns

- Current settlement rule: available shop balance is credited after 7 days from successful delivery with confirmed customer payment and no active return/complaint, independently of GHN remittance. Waiting-for-platform-cash controls/copy have been removed; newer withdrawal behavior is documented in `marketplace-finance.md`.

- Settings links `/wallet`; Orders and Wallet link `/return-requests`. Wallet shows server-projected available/pending balances, prospective refund-debt offset, earning history, filters and pagination. No withdrawal/transfer action.
- `features/wallet.ts` validates finance DTOs; `use-shop-finance.ts` scopes state to selected shop/path and refreshes on focus/30s. Loading/errors hide old balances; retry is available. Wallet cards and lists wrap at phone widths.
- Order detail shows “Yêu cầu trả hàng” during the server-approved seven-day window or when an existing request needs follow-up. Existing requests remain accessible beyond the deadline. Return list is read-only; admin handles approval/refund confirmation.
- Requires backend wallet/returns/return-window endpoints. No invented balances or cached list data as financial truth.
- Vitest, TypeScript, ESLint and web export verified. Ignored `.expo/wallet-visual.cjs` uses isolated API fixtures to verify Settings navigation, filters, responsive widths320/768/1024/1440, errors/retry and buyer submission/expiry; screenshots remain in `.expo`.
