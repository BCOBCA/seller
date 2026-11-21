# Product reviews

Products links to `/reviews`. Responsive review cards expose stars, buyer text/images, historical product/variant/order context and a single editable shop reply. Filters and pagination execute server-side; the reply dialog validates 1–2,000 trimmed characters, guards pending submissions/closing, and handles conflicts without losing the draft.

Dashboard shortcut “Quản lý kho” is replaced by “Xem đánh giá” → `/reviews`. Each review offers “Xem sản phẩm”, “Xem đơn hàng” and reply/edit. Related-detail navigation selects the reviewed owned store first when opened from another store's notification. Order navigation uses the added API `orderId`, never the display orderCode; old backend responses keep reviews readable with the order button disabled until backend deployment.

`StoreReview` inbox targets are store IDs; the page resolves them against the signed-in account's stores rather than the selected store. Backend still enforces ownership. Seller reply saves enqueue a buyer notification. Review-list reloads on existing notification events; account/store changes remount and stale API results are ignored.

Backend contract, required migration and verification: `backend/docs/handoffs/published-reviews-and-seller-replies.md` in the parent workspace. No dependencies added. UI reference: TikTok Shop Product Ratings feed/filter/reply popup; existing BCA colors/components retained. 248 seller tests and TypeScript/lint passed; Chrome local sample-data checks passed at 1440px/390px.
