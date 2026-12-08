# Shop messaging

- `/messages` is reachable through the seller navigation; root desktop header stays visible. Mobile navigation stays visible below the workspace in normal layout flow, without covering the composer.
- Scope is current `shop.id`, keyed with authenticated account ID to clear conversation state on account/store changes. Backend allows only the current store owner to read/respond.
- Portable UI/helpers mirror frontend `src/components/chat/`, `src/features/chat.ts`, `src/features/use-chat.ts`; keep both repos synchronized. Seller transport uses existing authenticated API client with 120-second timeout only for media uploads.
- Added SDK-matched `expo-image-picker` and photo/video library permission text; no camera/microphone access requested.
- Requires backend migration `20261208083010_AddShopChat` and existing Cloudinary/JWT configuration. Polling: focused active thread 2s, inbox 10s. No presence, typing or push notifications.
- Validation: full seller suite 331 tests passed, including four chat contract/order/retry tests. TypeScript/lint/web export checked; portable UI exercised in desktop/mobile browser fixture. Native picker/system player needs device QA.
