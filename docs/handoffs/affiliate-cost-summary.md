# Seller Affiliate cost terminology

## Current scope (2026-12-07)

- AffiliateScreen now contains only product management: add/bulk enrollment, filters, sorting, twenty-item pagination and commission configuration.
- Removed the four summary tiles, the tab bar, order view and commission cost history view. The screen no longer requests summary/orders/commissions endpoints.
- AffiliateCostSummary and its obsolete component tests were removed. Existing settlement calculations and APIs remain unchanged.
- Seller suite: 313 tests passed. Workspace regression checks verify absence of removed views/API requests, shop scoping and suspended-product restrictions.
- The sections below describe earlier iterations.

- AffiliateCostSummary labels seller-funded commission as shop costs, with metric descriptions and settlement explanation. AffiliateScreen product/order labels distinguish shop funding, platform funding and total collaborator entitlement.
- Actual backend behavior: AffiliateProductSources freezes the basis (line value + platform voucher subsidy, excluding shipping) and rates. FinanceService creates SellerSettlement with NetAmount = gross - platform fee - shop Affiliate amount. Wallet settlement credits that net amount; platform-funded commissions are not deducted from the shop. Refund settlement reverses the appropriate original source amounts.
- UI-only change; no financial calculations or backend behavior changed. Eight focused seller tests, TypeScript and ESLint passed; desktop/mobile preview has no overflow or console errors.

## Workspace redesign

- AffiliateWorkspaceHeader, four tinted metrics, collapsible cost notice and pill tabs follow the supplied design. The fourth tile shows settled shop costs with pending shop costs in its caption; no fictional trend charts.
- AffiliateProductBrowser replaces product cards with a selectable desktop table and responsive mobile cards. Sidebar status/rate filters, search, category/sort dialogs, numbered20-item paging, first/last navigation, bulk editing, disabled suspended selections and real edit/history/detail actions.
- Query construction lives in affiliateProductsPath. Filters/sort reset page and selection; store ownership remains part of every seller request. Existing enrollment/history modals and order/commission data flows remain in AffiliateScreen.
- Requires backend ProductsAsync support for existing sort values name/price-asc/price-desc. Sorting uses effective active-variant selling prices before paging. No schema/dependency changes.
- Verification: 312-test seller suite plus three workspace integration tests, TypeScript, targeted ESLint, Expo web export, backend PostgreSQL sort/ownership regression. Browser preview checked filters, checkbox clearing, suspended exclusion,20+20+1 paging, details, edit/history callbacks, cost details and320/390px layouts without overflow or console errors.
- Follow-up: product row actions now retain only the pencil for commission configuration; user removed the history and more/detail buttons. Removed their unused screen state and detail dialog; underlying audit history service/component remains available.
