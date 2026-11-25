# Seller voucher form guidance

## Requirements
- Offer an editable, consistent description template derived from the current shop/product scope and minimum order. Never overwrite existing description automatically. Description grows with its content using the existing autoGrow Field support; limit stays 10,000 characters.
- Explain VND amounts with examples (20000 means 20.000đ, no separators), percentage values, minimum order, total and per-user uses. Keep fixed/percentage cap behavior.
- Add a calendar to both start/end fields with month navigation, date and 24-hour time selection, cancel/apply, accessible labels and disabled state. Keep manual input and existing Vietnam time to UTC conversion/validation. Calendar edits only commit on Apply.

## Implementation
1. Add tests for guidance, template scope, calendar/leap-year behavior and Vietnam time conversion.
2. Add focused helpers and a reusable VoucherDateTimeField with a cross-platform calendar dialog, using existing components and theme.
3. Connect fields/help/template to the form. Run tests, typecheck/lint and browser checks for resizing, calendar cancel/apply and submission.

No dependencies, API/schema changes or unrelated edits. Preserve existing edit/copy data. Follow current TypeScript/React Native conventions. Sources: React Native Modal/TextInput docs, Expo SDK 58 reference.

Commands (seller): `npm test`; `npm run typecheck`; `npm run lint`; `npm run build`.

## Two description presets
- Replace the generic insert button with a template selector and modal containing fixed/percentage options, examples and a live preview. The description reads as customer-facing prose, including the benefit, cap for percentages, minimum, per-customer uses and shop scope.
- Applying chooses the corresponding discount type. Switching types clears incompatible discount/cap values rather than reinterpreting currency as a percentage; explain this before Apply. Required missing values appear as placeholders until entered and existing validation blocks submission.
- While template mode is active, relevant form changes regenerate the description. Direct editing switches to custom mode; existing descriptions start in custom mode. Opening/cancelling never changes data. Replacing custom text uses an explicit replacement action label.
- Verify fixed/percentage rendering, zero minimum, malformed values, type switching, custom-text preservation, modal cancellation and browser layout.
- For selected-product scope, both preset types show `Áp dụng cho một số sản phẩm của shop.` followed by a newline-separated list of selected product names. The picker preview and generated description share the same product data and update as selections change. Whole-shop scope has no product list.

## Date display
Start/end inputs, placeholders, help and validation messages use `DD/MM/YYYY HH:mm`. A boundary adapter converts complete manual entries to the existing canonical draft format; partial entries remain editable. Calendar internals and UTC API payloads retain their existing contract.
