export type ChatSide = 'BUYER' | 'SHOP';
export type ChatContextType = 'product' | 'order' | 'voucher';
export type ChatContext = { type: ChatContextType; id: string; name: string; imageUrl: string; price: number | null; originalPrice: number | null; code: string | null; status: string | null };
export type ChatAttachment = { id: string; type: 'image' | 'video'; url: string; thumbnailUrl: string | null; mimeType: string; fileName: string; sizeBytes: number; width: number; height: number; durationMs: number | null };
export type ChatMessage = { id: string; conversationId: string; senderSide: ChatSide; clientMessageId: string; text: string; attachments: ChatAttachment[]; context: ChatContext | null; createdAt: string };
export type ChatConversation = { id: string; buyerUserId: string; storeId: string; buyerName: string; buyerAvatarUrl: string; storeName: string; storeSlug: string; storeLogoUrl: string; isVerified: boolean; side: ChatSide; canSend: boolean; lastMessageText: string; lastMessageAt: string; unreadCount: number; otherLastReadMessageId: string | null; otherLastReadAt: string | null };
export type ChatInbox = { items: ChatConversation[]; nextCursor: string | null };
export type ChatMessages = { items: ChatMessage[]; nextBeforeId: string | null; hasMore: boolean };
export type ChatUpload = { token: string; attachment: ChatAttachment };
export type ChatContextPage = { items: ChatContext[]; page: number; totalPages: number; totalItems: number };
export type ChatTransport = (method: 'GET' | 'POST' | 'PUT', path: string, body?: unknown, timeoutMs?: number) => Promise<unknown>;
export type ChatAttempt = { clientMessageId: string; text: string; attachmentTokens: string[]; context: { type: ChatContextType; id: string } | null };
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' ? value as Record<string, unknown> : {};
const validTime = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
export function readChatConversation(value: unknown): ChatConversation {
  const v = object(value);
  if (!['id', 'buyerUserId', 'storeId', 'buyerName', 'buyerAvatarUrl', 'storeName', 'storeSlug', 'storeLogoUrl', 'lastMessageText'].every(k => typeof v[k] === 'string')
    || !['BUYER', 'SHOP'].includes(String(v.side)) || typeof v.canSend !== 'boolean' || !validTime(v.lastMessageAt) || !Number.isInteger(v.unreadCount) || Number(v.unreadCount) < 0) throw new Error('Dữ liệu hội thoại không hợp lệ.');
  return value as ChatConversation;
}
export function readChatInbox(value: unknown): ChatInbox {
  const v = object(value);
  if (!Array.isArray(v.items) || !(v.nextCursor === null || typeof v.nextCursor === 'string')) throw new Error('Không tải được hộp thư.');
  return { items: v.items.map(readChatConversation), nextCursor: v.nextCursor };
}
export function readChatMessage(value: unknown): ChatMessage {
  const v = object(value);
  if (!['id', 'conversationId', 'clientMessageId', 'text'].every(k => typeof v[k] === 'string') || !['BUYER', 'SHOP'].includes(String(v.senderSide)) || !validTime(v.createdAt)
    || !Array.isArray(v.attachments) || !v.attachments.every(a => { const item = object(a); return typeof item.id === 'string' && ['image', 'video'].includes(String(item.type)) && typeof item.url === 'string' && /^https?:\/\//i.test(item.url); })) throw new Error('Dữ liệu tin nhắn không hợp lệ.');
  return value as ChatMessage;
}
export function readChatMessages(value: unknown): ChatMessages {
  const v = object(value);
  if (!Array.isArray(v.items) || typeof v.hasMore !== 'boolean' || !(v.nextBeforeId === null || typeof v.nextBeforeId === 'string')) throw new Error('Không tải được tin nhắn.');
  return { items: v.items.map(readChatMessage), hasMore: v.hasMore, nextBeforeId: v.nextBeforeId };
}
function preciseTime(value: string) {
  const whole = new Date(value).toISOString().slice(0, 19);
  return whole + '.' + (value.match(/\.(\d+)/)?.[1] ?? '').padEnd(7, '0').slice(0, 7);
}
export function compareChatTime(a: { id: string; createdAt: string }, b: { id: string; createdAt: string }) {
  const first = preciseTime(a.createdAt), second = preciseTime(b.createdAt);
  return first < second ? -1 : first > second ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
export function mergeChatMessages(previous: ChatMessage[], incoming: ChatMessage[]) {
  return [...new Map([...previous, ...incoming].map(m => [m.id, m])).values()].sort(compareChatTime);
}
export function chatRead(message: ChatMessage, conversation: ChatConversation) {
  return !!conversation.otherLastReadMessageId && !!conversation.otherLastReadAt && compareChatTime(message, { id: conversation.otherLastReadMessageId, createdAt: conversation.otherLastReadAt }) <= 0;
}
export function chatAttempt(clientMessageId: string, text: string, tokens: string[], context: ChatAttempt['context']): ChatAttempt {
  if (text.length > 4000 || tokens.length > 6 || !text.trim() && !tokens.length && !context) throw new Error('Nhập tin nhắn hoặc chọn ảnh/video, tối đa 4.000 ký tự và 6 tệp.');
  return { clientMessageId, text: text.trim(), attachmentTokens: [...tokens], context: context ? { type: context.type, id: context.id } : null };
}
// Request identifier only, never an authentication secret. Works without a native crypto dependency.
export function newChatId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const n = Math.floor(Math.random() * 16); return (c === 'x' ? n : (n & 3) | 8).toString(16); });
}
export function chatError(error: unknown) {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message || e?.message || 'Chưa kết nối được tin nhắn. Vui lòng thử lại.';
}
