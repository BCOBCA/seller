# Shop wallet reference redesign

- Objective: match the supplied red/cream wallet reference while retaining existing shop finance behavior.
- Keep the two main balances and exactly the three existing secondary figures: reserved withdrawals, paid withdrawals, disputed balance. Keep their labels, values and plain three-column container. Do not introduce revenue, transaction-count or other statistic cards.
- Use a red available-balance panel with withdrawal shortcut, cream pending panel, compact expandable seven-day policy, status navigation, and aligned order receipts. Existing debt/offset warning remains conditional financial information.
- Preserve server balances, status filters, pagination, refresh, order navigation, withdrawal route and loading/error/empty states. Do not invent fee-category tabs, search or dates unsupported by the endpoint.
- Stack balances and receipt facts on narrow screens; desktop receipts align in columns. Retain accessible labels and touch targets.
- Stack: existing Expo 58 / React Native 0.88, shared theme, lucide and react-native-svg; no new dependencies or backend edits.
- Files: `src/screens/WalletScreen.tsx`, wallet presentation components under `src/components/wallet/`; existing finance tests under `tests/`.
- Style: typed functional components, `StyleSheet.create`, existing `money` / `dateTime` formatters. Example: `<Text style={ui.label}>{money(summary.reservedBalance)}</Text>`.
- Plan: (1) restyle balance/policy and retain the three figures; (2) align receipts and status navigation; (3) verify types/lint, existing wallet tests and desktop/mobile browser previews.
- Commands: `npm run typecheck`, `npm run lint`, `node node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=2 tests/wallet.test.ts`, `npm run build`.
- Verification: visual-only changes use existing finance tests plus browser checks; add no implementation-mirroring tests. No commits, deployment, real payout or database changes in this task.
