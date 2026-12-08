import { describe, expect, it } from 'vitest';
import { chatAttempt, chatRead, mergeChatMessages, readChatConversation, readChatMessage, readChatMessages, type ChatMessage, type ChatConversation } from '../src/features/chat';

const message = (id: string, createdAt: string): ChatMessage => ({ id, conversationId: 'thread', senderSide: 'BUYER', clientMessageId: 'client-' + id, text: 'Xin chào', attachments: [], context: null, createdAt });
describe('shop chat contract and ordering', () => {
  it('keeps microsecond order and deduplicates polling/history responses by message id', () => {
    const first = message('z', '2026-12-08T10:00:00.000001+00:00'), second = message('a', '2026-12-08T10:00:00.000002+00:00');
    expect(mergeChatMessages([second], [first, second]).map(m => m.id)).toEqual(['z', 'a']);
    expect(mergeChatMessages([first], [{ ...first, text: 'Updated' }])[0].text).toBe('Updated');
  });
  it('marks a sent message seen only through the other side read pointer', () => {
    const first = message('a', '2026-12-08T10:00:00.000001Z');
    const conversation = { otherLastReadMessageId: 'z', otherLastReadAt: '2026-12-08T10:00:00.000002Z' } as ChatConversation;
    expect(chatRead(first, conversation)).toBe(true);
    expect(chatRead(message('b', '2026-12-08T10:00:00.000003Z'), conversation)).toBe(false);
    expect(chatRead(first, { ...conversation, otherLastReadMessageId: null })).toBe(false);
  });
  it('builds a stable retry payload from text, upload tokens and context ids only', () => {
    const context = { type: 'product' as const, id: 'product' };
    const result = chatAttempt('key', '  Tư vấn giúp tôi  ', ['signed-upload'], context);
    expect(result).toEqual({ clientMessageId: 'key', text: 'Tư vấn giúp tôi', attachmentTokens: ['signed-upload'], context });
    expect(() => chatAttempt('key', ' ', [], null)).toThrow();
    expect(() => chatAttempt('key', 'x'.repeat(4001), [], null)).toThrow();
    expect(chatAttempt('key', '', [], context).context).toEqual(context);
  });
  it('rejects malformed message, conversation and pagination data', () => {
    expect(readChatMessage(message('a', '2026-12-08T10:00:00Z')).id).toBe('a');
    expect(() => readChatMessage({ ...message('a', 'bad'), senderSide: 'ADMIN' })).toThrow();
    expect(() => readChatConversation({ id: 'other' })).toThrow();
    expect(() => readChatMessages({ items: [null], hasMore: false, nextBeforeId: null })).toThrow();
  });
});
