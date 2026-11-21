# Seller notifications

- Desktop header and mobile navigation both link to `/notifications`. The header highlights the active route; no notification popup or modal remains.
- `app/notifications.tsx` retains its export through `HeaderNotifications.tsx`; the page now lives in `screens/NotificationsScreen.tsx`, with the reference layout in `components/notifications/SellerNotificationsView.tsx`. Desktop: 220px category sidebar, title/action strip, status pills/sort and compact unread/read rows. Mobile: horizontally scrolling categories and simplified rows.
- Full durable inbox loads at 100 items/request via the existing account-scoped API; counts, combined category/read filtering and sort cover all loaded records. UI pages contain 10 rows. Mapper preserves target metadata; categories derive from metadata only. Known order/product/store rows navigate after marking read. Unknown targets only mark read.
- Mark-all processes unread notifications in batches of five, blocks concurrent writes, reloads even after partial failure and publishes changes to the bell. Account changes remount inbox state; stale/unmounted loads cannot update it. Visible loading, empty, refresh and retry/error states retained.
- Current API exposes target metadata but not order/shipment event status. Badges honestly show `Mới`/`Đã đọc`; no invented `Chờ lấy hàng`/`Đang xử lý` state or classification from message text. No backend changes or dependencies.
- Validation: 228 seller tests, typecheck and lint pass. Isolated real provider/router browser fixture verified category counts/filtering, oldest sorting, mark-read before opening the exact order, and global mark-all clearing counts and bell. Desktop, 390px and 320px: no horizontal overflow, no nested buttons, console clean. Fixture files removed.

`SellerProvider` owns an account-scoped unread flag via `useUnreadNotifications`. Scan durable pages until an unread item is found; preserve the previous flag on transient/incomplete responses and ignore stale account responses. Desktop/mobile share `NotificationBell`. Live polling compares IDs and read timestamps, including the initial snapshot. Earlier real-provider QA also verified unread → read/clear → new live order/restore.

Spec: ../specs/notifications-reference.md

Unread-count display: sidebar category badges now count unread items only and hide at zero. Status tabs show plain `Tất cả`/`Đã đọc`; only `Chưa đọc` has a positive count. Reading all notifications removes all badges/counts while retaining read history. Verified 17 focused seller tests, typecheck/lint and browser mixed/all-read states. Matches customer FE behavior.
