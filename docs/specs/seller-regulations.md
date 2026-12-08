# Seller regulations page

- Add a link named “Quy định dành cho nhà bán hàng” in Settings, immediately before the profile editor displaying “Cài đặt hiển thị”. Link opens `/seller-regulations`.
- Display the complete supplied version 1.0 document: 17 chapters, 52 articles, original paragraphs, lists, bold text and two tables. Preserve source verbatim as JSON text; do not rewrite policy, add an acceptance checkbox or invent an effective date.
- Reader: existing Page/back navigation, version label, expandable chapter headings and expand/collapse all; first chapter open initially. Tables scroll horizontally on narrow screens. Text selectable; semantic headings and expansion state.
- Existing Expo/React Native/theme stack. Source `src/data/seller-regulations.json`; parsing `src/features/seller-regulations.ts`; screen/route in existing directories. No dependencies/backend writes.
- Plan: source import and focused completeness/parser tests; reader and settings link; types/lint/tests and local browser desktop/mobile review.
- Commands: `node node_modules/vitest/vitest.mjs run --pool=threads --maxWorkers=2`; `npm run typecheck`; `npm run lint`.
- Tests: source integrity, 17 chapters and sequential 52 articles, list markers, table cells and paragraphs; no truncated source or HTML execution.
- Source attachment SHA256: recorded in integrity test against the decoded JSON content. No deployment or commit requested.
