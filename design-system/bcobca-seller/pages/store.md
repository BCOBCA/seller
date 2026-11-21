# Seller store profile

Match the user reference: short photographic cover, overlapping square logo,
inline shop name/live badges/metadata, view and edit actions. Four functional tabs:
general, branch address, visibility and verification. General uses a detail table
beside verification/settings/system cards at 760px+, stacked below. Form field
groups use two columns at 680px+, stacked below. Keep a 1280px content maximum,
16px gutters, soft borders and restrained shadows. Existing system font/Lucide.

Default cover depicts a shop, products and sales/order fulfillment. Apply a 30%
white tint only when the shop has no cover. Shop-uploaded covers retain full color.
Identity padding must explicitly reset desktop paddingLeft on mobile. Never
fabricate verification or follower counts. Preview respects visibility settings.
Forms keep visible labels, inline errors and save/cancel feedback.
Do not show backend implementation labels, fabricate verification, or enable
product/order writes with the owner profile editor.

Web uploads accept JPEG/PNG/WebP up to 5 MB using the existing authenticated image
service. Image URL fields remain usable across platforms. Keep saving disabled
during uploads, preserve drafts on errors, block store switching during editing,
and warn on browser reload with unsaved changes. Header camera dialogs save their
selected image immediately when Xong is pressed, without opening the profile form
or requiring another confirmation. Preserve unrelated profile drafts and keep
failed image saves in the dialog for retry.
