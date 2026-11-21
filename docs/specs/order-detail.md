# Seller order detail

## Objective and acceptance
Load the selected order from the owner-scoped detail endpoint, independently of the list cache.
Show recipient/contact/address snapshots, customer note, every ordered line (image, historical name/SKU, current variant label when available, quantity, unit price, line discount/total), authoritative order totals, payment method/status/paid time, shipments/tracking/dates, lifecycle timestamps and status history including notes.
Missing metadata must be explicit; never infer COD or fabricate shipping/payment information. Keep order-changing actions gated by existing permissions. Responsive layout: stacked on small screens, two columns on desktop; max width 1280.

## Plan
1. Add backward-compatible optional detail fields to seller DTOs; populate the detail endpoint after existing ownership/mixed-store checks. No schema or auth changes.
2. Validate the full detail response, fetch it with stale-response protection, and render the details.
3. Verify contract, visibility, financial values and store isolation; export the web build and document handoff.

## Structure and style
Backend: `BCOBCA.BLL/DTOs/SellerDtos.cs`, `Services/SellerService.cs`; regression tests: `BCOBCA.Tests/SellerReadTests.cs`.
Seller: `src/features/order-detail.ts`, `use-order-detail.ts`, `src/screens/OrderDetailScreen.tsx`; Vitest tests under `tests/`.
Follow existing explicit DTO/mapper style (`const order = mapOrder(value)`); reuse Page/Card/ProductPicture and theme tokens. No new dependencies.

## Verification commands
Seller: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
Backend: `dotnet test BCOBCA.Tests/BCOBCA.Tests.csproj --filter FullyQualifiedName~SellerReadTests`.
Review: order and store identity checks, no cross-store exposure, historical prices retained, missing metadata and load failures handled.

## Compact presentation
Reduce the seller detail page to a 1080px container, 20px page heading,
15px card headings, 12px body text and 10px secondary text. Cards use 12px
padding and 8px internal gaps; desktop sidebar is 320px and product images
are 52px. Keep long notes, addresses and identifiers fully visible.
Use compact buttons (36px desktop, 44px mobile touch targets), scoped to this
page through optional shared UI props; other screens retain their defaults.

Plan: add opt-in compact shared controls, apply local detail styles, then run
existing order tests, typecheck, lint, web export and responsive browser checks.

## Seller status updates
Provide the update button in the page header beside reload, without a separate
update card. Owners can confirm a pending order; GHN controls pickup/shipping. PUT
`/seller/stores/{storeId}/orders/{id}/status` accepts the existing status DTO,
restricted to CONFIRMED and requires the checkout GHN snapshot. Carrier callbacks
advance shipping. Reuse owner and mixed-store exclusions, enforce
valid transitions, record actor/history, notify buyer and update SellerOrder.
Do not enable unrelated write placeholders or seller completion/payment actions.
Disable duplicate submissions; show pending/error/success feedback and refresh
detail, list status and summary counters after success.

Plan: reproduce visibility/security cases in tests, implement scoped endpoint,
connect the existing action callback, then run seller checks and backend tests.
GHN staging, live updates and native push setup are documented in
`../../../frontend/docs/setup/ghn-and-push-notifications.md`.
