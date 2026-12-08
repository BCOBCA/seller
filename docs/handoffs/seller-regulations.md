# Seller regulations

- Settings link “Quy định dành cho nhà bán hàng” added immediately above StoreProfileEditor/display settings in `StoreScreen.tsx`. Opens `/seller-regulations` through Expo Router.
- `SellerRegulationsScreen` is a read-only chapter reader: first chapter expanded, per-chapter toggles, expand/collapse all, selectable paragraphs, bold spans, original numbering/bullets and horizontally scrollable tables.
- Complete user-supplied version 1.0 stored verbatim as a JSON string in `src/data/seller-regulations.json`. 17 chapters / 52 articles / 2 tables. No policy rewriting, acceptance flow, effective-date invention or financial behavior changes.
- Integrity test checks decoded UTF-8 SHA256 `85c8ef508692074ef30c364e14447e5ea3302693127e9f14d863c212cdbfc1f8` against the attachment; parser and settings navigation/order tests included.
- TypeScript and repository lint passed; full seller suite: 47 files / 323 tests. Local browser checked settings link placement and navigation, desktop/mobile presentation, expand-all rendering all 52 articles including the closing sentence and tables, no page horizontal overflow or console errors.
- Browser used isolated `.local/shop-wallet-preview` with mocked shop/editor/router only; document and settings screen use real source. No backend/migration, deployment or commit.
