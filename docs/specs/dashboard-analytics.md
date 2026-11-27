# Seller dashboard analytics

## Scope
Add the four reference panels to the existing seller overview: revenue + order counts by day, order-status doughnut, recent orders and ranked best-selling products. Preserve revenue hero, metric shortcuts, pending tasks, quick actions and admin-style preset/calendar controls. Hide vertical scroll indicators and stack panels on mobile.

## Data rules
Use only the selected store's already-loaded orders/products from SellerProvider. Store switching must not retain prior-store rankings or chart selection. Apply the same Vietnam-time period to all four panels. Completed-order merchandise revenue excludes shipping and cancelled/refunded orders. Group all order statuses once; refunded/cancelled share one group. Rank completed-order quantities by product ID, merge variants, keep historical names if a product is no longer in the catalogue, and never invent prices or photos. Recent rows open actual seller order details; product rows open existing seller product detail routes when available.

## Tasks and verification
1. Extend pure dashboard aggregation without breaking existing revenue-day contract; write period/ranking/status regressions first.
2. Upgrade revenue chart with bars, touch/hover/keyboard tooltip controls, add status and top-products panels, and integrate responsive layout. Reuse existing product images/status labels/navigation.
3. Run seller tests, typecheck, lint and web export; inspect populated/empty desktop and mobile browser views. Document handoff. No API/database/deployment changes.

## Follow-up layout and filter
Top-products card reserves at least 340px and matches the neighboring tasks card on desktop. Presets: today, 7/30 days, current month; custom range up to 93 inclusive days, no future dates. All analytics use Vietnam dates and compare revenue with the equally long preceding period.
