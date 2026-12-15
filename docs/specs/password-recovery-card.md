# Password recovery card redesign

Match the supplied split card reference for Buyer FE and Seller: rounded white card, blush illustration panel (38%), right-hand form, pale blue email input, red gradient send action, support action and back-to-login link. Use the user's replacement padlock/reset illustration rather than the earlier envelope concept. At mobile widths stack a smaller illustration over the form without overflow.

Keep the existing email/code/password state machine and API calls. Style subsequent steps consistently. Use the established support address `mxh@baochi.online`, show a fallback when the mail application cannot open, and retain disabled/busy/error handling, keyboard labels and password visibility controls. Seller recovery gets its own full-width scene instead of nesting a split card inside AuthLayout's login card. Buyer retains its site header.

Tasks: create/reuse the final padlock asset and card/field/action presentation in both separate repositories; connect existing forms without modifying recovery logic; verify existing recovery tests, both TypeScript/lint checks and browser layouts/flow at mobile and desktop sizes. No backend changes or new dependencies; do not auto-commit.
