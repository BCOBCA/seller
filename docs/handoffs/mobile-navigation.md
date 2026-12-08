# Mobile seller navigation

- Footer below 1024px: Tổng quan, Đơn hàng, Tin nhắn, Thông báo, Thêm. Desktop navigation unchanged.
- More sheet slides up and contains the remaining existing destinations: Sản phẩm, Affiliate, Cửa hàng, Cài đặt. Derived from `sellerTabs`; no routes removed.
- Header copy and close icon are omitted. Close through backdrop, native back/Escape or selecting a destination. Route changes reset the sheet; moving to desktop unmounts it.
- Active state includes product/order details, returns, reviews, vouchers and settings subpages. Notification badge and safe-area spacing retained. Footer stays in normal layout flow below chat.
- Checks: focused navigation tests cover five actions, desktop visibility, nested selection and close/navigation; TypeScript/lint and mobile browser fixture verify rendering/interactions.
