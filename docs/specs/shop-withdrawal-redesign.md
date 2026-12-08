# Shop withdrawal parity with user form

- Objective: match user withdrawal page: 640px form, pink balance strip with available/withdrawable amounts, withdraw-all action, amount field, bank picker, recipient fields, pink summary and red submit action. Request/history tabs retain the existing history workflow.
- Keep seller endpoints, balance projection, min/max/revision validation, amount precision, withdrawal holds and payout evidence unchanged. Shop settings have no withdrawal fee; do not reuse user fee configuration or fabricate saved-bank persistence.
- Use the existing public bank snapshot/picker from frontend, with React Native Image instead of adding expo-image. No account details are sent to a directory service or persisted locally.
- Preserve a frozen request/key on uncertain transport/server outcomes; disable editing until retry resolves that same request. Disable duplicate submission and remount controller when shop changes.
- Plan: (1) focused quote/request validation tests; (2) presentation and existing bank picker; (3) controller/history integration; (4) typecheck, lint, tests and isolated browser preview.
- Source: seller `src/screens/ShopWithdrawalsScreen.tsx`, `src/components/wallet/`, `src/features/shop-withdrawal.ts`; tests under `tests/`.
- Style: existing typed React functions, `StyleSheet.create`, theme money formatter. Example: `<Text style={ui.label}>{money(quote.amount)}</Text>`.
- Commands: `node node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=2 tests/shop-withdrawal.test.ts tests/bank-directory.test.ts`; `npm run typecheck`; `npm run lint`.
- Verify limits, missing data, decimals, available/max cap and bank validation; browser mobile/desktop, picker, tabs and submit states with local fixture API only.
- Boundaries: no backend edits, production payout, saved bank service, new dependencies, deployment or commits.
