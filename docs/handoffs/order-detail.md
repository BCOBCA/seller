# Seller order detail

- `OrderDetailScreen` fetches `/seller/stores/{storeId}/orders/{id}` through `useOrderDetail`, not the list cache. Includes loading/error/retry, route/order identity validation, and ignores stale results after store/route changes.
- `mapOrderDetail` validates detail metadata, dates, arrays, amounts and image URLs; no implicit COD. `OrderDetailView` renders customer notes unchanged, items (historical names/SKU/prices/discounts), recipient/address snapshot, payment status/method/time, financial breakdown, vouchers, shipments, timestamps and history notes. Desktop two columns; small screens stacked; page width 1080.
- Backend `SellerService.OrderAsync` retains owner/store/mixed-order exclusions and adds detail-only queries. Optional DTO additions keep list clients compatible. No schema/auth changes. No payment provider secrets or transaction payloads exposed.
- Variant names and product images come from current catalog metadata; names/SKUs/prices and recipient/address/note come from order records. Deleted metadata is shown as unavailable.
- Order status actions use `canUpdateOrders` for authenticated owners with a selected store. Other write placeholders remain gated by `canWrite: false`.
- Ship backend and seller web together. The strict detail mapper expects the expanded endpoint; an old backend results in the visible retry/error state.
- Verification: 165 seller tests, typecheck, lint and web export passed. Backend built with .NET 10.404; `SellerReadTests` passed against isolated PostgreSQL 18, covering complete metadata, historical amounts, owner restrictions and mixed-store exclusion. Temporary server stopped afterward. Chrome DevTools could not attach because its profile was already in use; no live browser verification.

## Compact detail presentation
- Detail-only compact Page/Button/StatusBadge props retain shared defaults for other screens.
- Page heading 20px; section headings 15px; body 12px; secondary text 10px.
- Cards: 12px padding, 8px internal gaps, 12px between cards; sidebar 320px; product pictures 52px.
- Action buttons: 36px desktop, 44px below 1024px; existing action permissions unchanged.
- Verification: 165 seller tests, typecheck, lint and web export passed. Browser localhost:8083 opens login; live authenticated order detail could not be inspected in this session.

## Order status updates
- Header action sits beside reload; no separate update card. Only pending orders show confirmation. GHN controls handover; no manual shipping action remains.
- `advanceOrder` PUTs the owner-scoped status endpoint, maps the response and updates list/cache counters only for the originating store generation. Detail refreshes on success. Duplicate requests are blocked; pending/error/success feedback is visible.
- Backend `SellerService.OrderStatus.cs` allows only CONFIRMED with a stored GHN request snapshot, excludes mixed-store orders and validates transitions. GHN webhook/worker controls shipment creation and pickup/completion. Buyer and seller receive notifications. See backend `docs/handoffs/ghn-order-lifecycle.md` and frontend `docs/setup/ghn-and-push-notifications.md`.
- Verification: 183 seller tests, typecheck, lint and web export passed. Backend compiled with local .NET 10.0.404; expanded SellerReadTests passed against isolated PostgreSQL 18, including ownership, mixed stores, invalid/duplicate transitions and history. Test server stopped.
- Browser fixture on localhost:8098 verified confirmation removes the manual action, GHN history/status and queued in-app notifications update without reload, and mobile layout has no horizontal overflow. No console errors/warnings. Real device push awaits EAS/FCM/APNs setup as requested.
