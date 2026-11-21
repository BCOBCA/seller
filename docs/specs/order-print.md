# Seller order printing

Add a printer action next to order confirmation in seller order detail. Use the already loaded store-scoped order; never fetch a different order or modify its status. Web opens a separate preview and the system print dialog, supporting A6 (105×148mm) and browser Save as PDF. Native hides the action until native printing is implemented.

The monochrome packing slip includes platform/shop identity, order number/date, receiver/contact/address, stored product names/variants/quantities (omit all SKU codes), merchandise/discount/shipping totals, payment status and exact COD. Paid/non-COD/cancelled/refunded orders must never request COD. Mask recipient and store phones to the first three and last two digits; mask the middle with asterisks. Show missing payment metadata explicitly. A cancelled/refunded slip is prominently marked not for shipment. Store details are current shop metadata; do not claim they are historical warehouse snapshots.

Use the real active shipment tracking number if available; otherwise clearly label the order number as an order barcode. Generate Code 128 SVG locally with @bwip-js/generic, preserving quiet zones. This is a platform packing slip, not an official GHN routing label or tax invoice. Escape all dynamic HTML; do not load remote fonts, images, barcode services or customer data. No arbitrary scripts or external navigation in the generated document. Keep the preview when print is cancelled. Popup blocking surfaces a useful error.

Default A6 print stylesheet with automatic overflow onto subsequent pages, repeat table header and avoid splitting individual rows. No fixed paper-height clipping. Preview has Print / Save PDF and Close controls, hidden in print.

Plan: document/model tests → HTML template and safe browser print adapter → header button → screen/browser checks, full seller tests, typecheck/lint and web export. Commands: npm test; npm run typecheck; npm run lint; npm run build.
