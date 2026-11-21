# Seller cancellation reasons

- Order detail header offers cancellation only for pending, unpaid orders with update permission. User chose to prohibit seller cancellation after confirmation.
- Centered cancellation popup offers presets or `Khác` with a required custom reason (max 500 chars). Dimmed backdrop, close button and scroll/keyboard handling work on desktop/mobile; dismissal is blocked while pending. Backdrop and content are siblings to prevent nested buttons. Submit goes through existing `advanceOrder` and owner-scoped status PUT with `{ status: 'CANCELLED', reason }`; success refreshes detail and store list/summary.
- Backend stores seller account/reason in history and sends customer wording identifying store cancellation. No client-supplied actor is accepted.
- 211 seller tests, typecheck/lint pass. Browser verified custom reason submission and mobile layout without overflow or console errors. Fixture removed.
- API and backend test details: ../../../backend/docs/handoffs/order-cancellation-reasons.md

Popup follow-up: 232 seller tests, typecheck/lint pass. Desktop browser verified custom reason submission and close; 390px verified centered popup without overflow or nested buttons. Fixture removed after QA.
