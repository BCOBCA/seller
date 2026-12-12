# Seller return workflow v2

Backend contract/schema: `backend/docs/specs/wallet-returns-v2.md` and backend handoff of the same name.

- ReturnRequestDetailScreen accepts image/video uploads, preserves proof per action and shows case evidence/history.
- WAITING_SHOP_CONFIRM offers confirmation of the admin ruling; WAITING_RETURN offers carrier waybill creation; ESCALATED offers a linked admin complaint. Neither confirmation nor carrier creation pays the buyer.
- Real receiving status is required before inspection approval. Disputes can include proof and keep the money held pending admin handling.
- `features/return-evidence.ts` uses the existing Expo 58 ImagePicker and authenticated `/after-sales/attachments`; uploads receive the same 120-second transport allowance as chat media.
- Typecheck, lint, web export and 337 existing tests passed. Provider behavior was tested with backend fakes; no live waybill was created.
