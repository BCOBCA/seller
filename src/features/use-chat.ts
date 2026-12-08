/* Network subscriptions reset their local state when the account/search scope changes. */
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { chatError, mergeChatMessages, readChatConversation, readChatInbox, readChatMessage, readChatMessages, type ChatAttempt, type ChatConversation, type ChatMessage, type ChatTransport } from './chat';

export function useChatActive() {
  const [focused, setFocused] = useState(true), [foreground, setForeground] = useState(AppState.currentState === 'active');
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  useEffect(() => { const sub = AppState.addEventListener('change', state => setForeground(state === 'active')); return () => sub.remove(); }, []);
  return focused && foreground;
}

export function useChatInbox(request: ChatTransport, storeId?: string) {
  const active = useChatActive();
  const [items, setItems] = useState<ChatConversation[]>([]), [search, setSearch] = useState(''), [debounced, setDebounced] = useState('');
  const [error, setError] = useState(''), [loading, setLoading] = useState(true), [loadingMore, setLoadingMore] = useState(false);
  const cursor = useRef<string | null>(null), lock = useRef(false), generation = useRef(0);
  const retry = useRef({ failures: 0, at: 0 });
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setDebounced(search.trim()), 300); return () => clearTimeout(timer); }, [search]);
  const load = useCallback(async (more = false, automatic = false) => {
    if (automatic && Date.now() < retry.current.at) return;
    if (lock.current || more && !cursor.current) return;
    lock.current = true; const run = generation.current;
    if (more) setLoadingMore(true);
    try {
      const path = `/chat/conversations?limit=20${storeId ? `&storeId=${storeId}` : ''}&search=${encodeURIComponent(debounced)}${more && cursor.current ? `&cursor=${encodeURIComponent(cursor.current)}` : ''}`;
      const data = readChatInbox(await request('GET', path));
      if (generation.current !== run) return;
      setItems(previous => {
        const next = more ? [...previous, ...data.items] : [...data.items, ...previous.filter(c => !data.items.some(n => n.id === c.id))];
        return [...new Map(next.map(c => [c.id, c])).values()].sort((a, b) => Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt));
      });
      if (more || !cursor.current) { cursor.current = data.nextCursor; setHasMore(!!data.nextCursor); }
      retry.current = { failures: 0, at: 0 }; setError('');
    } catch (e) { if (generation.current === run) { retry.current.failures++; retry.current.at = Date.now() + Math.min(60000, 10000 * 2 ** Math.min(retry.current.failures, 3)); setError(chatError(e)); } }
    finally { if (generation.current === run) { lock.current = false; setLoading(false); setLoadingMore(false); } }
  }, [request, storeId, debounced]);
  useEffect(() => { const run = ++generation.current; cursor.current = null; setHasMore(false); setItems([]); setLoading(true); lock.current = false; void load(); return () => { generation.current = run + 1; }; }, [load]);
  useEffect(() => { if (!active) return; const timer = setInterval(() => void load(false, true), 10000); return () => clearInterval(timer); }, [active, load]);
  const update = useCallback((conversation: ChatConversation) => setItems(previous => [...new Map([conversation, ...previous.filter(c => c.id !== conversation.id)].map(c => [c.id, c])).values()].sort((a, b) => Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt))), []);
  return { items, search, setSearch, error, loading, loadingMore, hasMore, load, update };
}

export function useChatThread(request: ChatTransport, conversation: ChatConversation, onConversation: (value: ChatConversation) => void) {
  const active = useChatActive(), id = conversation.id;
  const [messages, setMessages] = useState<ChatMessage[]>([]), [loading, setLoading] = useState(true), [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState(''), [sending, setSending] = useState(false), [attempt, setAttempt] = useState<ChatAttempt | null>(null);
  const [sendError, setSendError] = useState('');
  const [acknowledged, setAcknowledged] = useState('');
  const before = useRef<string | null>(null), newest = useRef<string | null>(null), polling = useRef(false), olderLock = useRef(false), sendLock = useRef(false), readLock = useRef(false), readId = useRef('');
  const alive = useRef(true), metaCallback = useRef(onConversation), pending = useRef<ChatAttempt | null>(null);
  useEffect(() => { metaCallback.current = onConversation; }, [onConversation]);
  const [hasOlder, setHasOlder] = useState(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const receive = useCallback((items: ChatMessage[], advance = true) => {
    if (!alive.current) return;
    setMessages(previous => mergeChatMessages(previous, items));
    if (advance && items.length) newest.current = items[items.length - 1].id;
    const sent = pending.current;
    if (sent && items.some(m => m.clientMessageId === sent.clientMessageId && m.senderSide === conversation.side)) {
      pending.current = null; setAttempt(null); setAcknowledged(sent.clientMessageId); setSendError('');
    }
  }, [conversation.side]);
  const retry = useRef({ failures: 0, at: 0 });
  const refresh = useCallback(async (automatic = false) => {
    if (automatic && Date.now() < retry.current.at) return;
    if (polling.current) return; polling.current = true;
    try {
      const after = newest.current;
      const data = readChatMessages(await request('GET', `/chat/conversations/${id}/messages?limit=30${after ? `&afterId=${after}` : ''}`));
      if (!alive.current) return;
      if (!after) { before.current = data.nextBeforeId; setHasOlder(!!data.nextBeforeId); }
      receive(data.items);
      const meta = readChatConversation(await request('GET', `/chat/conversations/${id}`));
      if (alive.current) { retry.current = { failures: 0, at: 0 }; metaCallback.current(meta); setError(''); }
    } catch (e) { if (alive.current) { retry.current.failures++; retry.current.at = Date.now() + Math.min(30000, 2000 * 2 ** Math.min(retry.current.failures, 4)); setError(chatError(e)); } }
    finally { polling.current = false; if (alive.current) setLoading(false); }
  }, [request, id, receive]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (!active) return; void refresh(); const timer = setInterval(() => void refresh(true), 2000); return () => clearInterval(timer); }, [active, refresh]);
  const loadOlder = async () => {
    if (olderLock.current || !before.current) return; olderLock.current = true; setLoadingOlder(true);
    try { const data = readChatMessages(await request('GET', `/chat/conversations/${id}/messages?limit=30&beforeId=${before.current}`));
      if (alive.current) { setMessages(previous => mergeChatMessages(data.items, previous)); before.current = data.nextBeforeId; setHasOlder(!!data.nextBeforeId); setError(''); }
    } catch (e) { if (alive.current) setError(chatError(e)); }
    finally { olderLock.current = false; if (alive.current) setLoadingOlder(false); }
  };
  const markRead = async (messageId: string) => {
    if (!active || readLock.current || readId.current === messageId) return;
    readLock.current = true;
    try { await request('PUT', `/chat/conversations/${id}/read`, { messageId }); readId.current = messageId;
      const meta = readChatConversation(await request('GET', `/chat/conversations/${id}`)); if (alive.current) metaCallback.current(meta);
    } catch { /* Retry from the next visibility/refresh event without hiding the thread. */ }
    finally { readLock.current = false; }
  };
  const send = async (value: ChatAttempt) => {
    if (sendLock.current) return; sendLock.current = true; setSending(true); setSendError(''); pending.current = value; setAttempt(value);
    try { const result = readChatMessage(await request('POST', `/chat/conversations/${id}/messages`, value));
      if (alive.current) { receive([result], false); pending.current = null; setAttempt(null); setAcknowledged(value.clientMessageId); void refresh(); }
    } catch (e) { if (alive.current) {
      const failure = e as { status?: number; response?: { status?: number } }; const status = failure.response?.status ?? failure.status;
      if (status && status >= 400 && status < 500 && status !== 408) { pending.current = null; setAttempt(null); }
      setSendError(chatError(e)); void refresh();
    } }
    finally { sendLock.current = false; if (alive.current) setSending(false); }
  };
  return { messages, loading, loadingOlder, hasOlder, loadOlder, error: sendError || error, refresh, sending, attempt, send, acknowledged, markRead, active };
}
