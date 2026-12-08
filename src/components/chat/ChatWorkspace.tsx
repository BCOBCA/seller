/* Async chat subscriptions reset loading/draft state when their external selection changes. */
/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { ArrowLeft, BadgeCheck, MessageCircle, Package, ReceiptText, Search, TicketPercent } from 'lucide-react-native';
import { colors } from '../../theme';
import { chatError, readChatConversation, type ChatContext, type ChatContextPage, type ChatContextType, type ChatConversation, type ChatTransport } from '../../features/chat';
import { useChatInbox } from '../../features/use-chat';
import { ChatAvatar, ChatContextCard, ChatIconButton } from './ChatBits';
import { ChatThread } from './ChatThread';

type Props = { request: ChatTransport; scopeStoreId?: string; initialStoreId?: string; initialConversationId?: string; initialContext?: { type: ChatContextType; id: string }; onExit: () => void; onShop: (value: ChatConversation) => void; onContext: (value: ChatContext) => void };
export function ChatWorkspace({ request, scopeStoreId, initialStoreId, initialConversationId, initialContext, onExit, onShop, onContext }: Props) {
  const { width } = useWindowDimensions(), wide = width >= 900;
  const inbox = useChatInbox(request, scopeStoreId);
  const [selected, setSelected] = useState<ChatConversation | null>(null), [opening, setOpening] = useState(!!initialStoreId || !!initialConversationId), [error, setError] = useState('');
  const [openRevision, setOpenRevision] = useState(0);
  const [action, setAction] = useState<{ type: ChatContextType; key: number }>();
  const updateInbox = inbox.update;
  const update = useCallback((value: ChatConversation) => { setSelected(old => old?.id === value.id ? value : old); updateInbox(value); }, [updateInbox]);
  useEffect(() => {
    if (!initialStoreId && !initialConversationId) return;
    let alive = true; setOpening(true); setError('');
    const open = initialConversationId ? request('GET', `/chat/conversations/${initialConversationId}`) : request('POST', '/chat/conversations', { storeId: initialStoreId });
    void open.then(readChatConversation).then(value => { if (alive) setSelected(value); }).catch(e => { if (alive) setError(chatError(e)); }).finally(() => { if (alive) setOpening(false); });
    return () => { alive = false; };
  }, [request, initialStoreId, initialConversationId, openRevision]);
  useEffect(() => { if (wide && !selected && !opening && !initialStoreId && !initialConversationId && inbox.items.length) setSelected(inbox.items[0]); }, [wide, selected, opening, initialStoreId, initialConversationId, inbox.items]);
  return <View style={{ flex: 1, width: '100%', maxWidth: 1440, alignSelf: 'center', backgroundColor: colors.surface, borderRadius: wide ? 18 : 0, borderWidth: wide ? 1 : 0, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row', minHeight: 0 }}>
    {(wide || !selected) && <View style={{ width: wide ? 250 : '100%', borderRightWidth: wide ? 1 : 0, borderColor: colors.border, minHeight: 0 }}>
      {!wide && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderBottomWidth: 1, borderColor: colors.border }}><ChatIconButton label="Thoát tin nhắn" onPress={onExit}><ArrowLeft size={20} color={colors.text} /></ChatIconButton><Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>Tin nhắn</Text></View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, margin: 12, paddingHorizontal: 10, borderRadius: 20, backgroundColor: colors.background }}><Search size={14} color={colors.muted} /><TextInput accessibilityLabel="Tìm kiếm cuộc trò chuyện" placeholder="Tìm kiếm cuộc trò chuyện" placeholderTextColor={colors.muted} maxLength={100} value={inbox.search} onChangeText={inbox.setSearch} style={{ flex: 1, paddingVertical: 10, fontSize: 11, color: colors.text }} /></View>
      {!!error && <Pressable accessibilityRole="button" onPress={() => setOpenRevision(n => n + 1)}><Text style={{ color: colors.primary, padding: 12 }}>{error} ? Thử lại</Text></Pressable>}
      <ScrollView onScroll={e => { const n = e.nativeEvent; if (n.contentOffset.y + n.layoutMeasurement.height >= n.contentSize.height - 120) void inbox.load(true); }} scrollEventThrottle={100} contentContainerStyle={{ padding: 6, gap: 3 }}>
        {inbox.items.map(item => { const name = item.side === 'BUYER' ? item.storeName : item.buyerName; return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`Trò chuyện với ${name}`} onPress={() => setSelected(item)} style={{ flexDirection: 'row', gap: 9, padding: 10, borderRadius: 12, backgroundColor: selected?.id === item.id ? '#FFECEE' : 'transparent', alignItems: 'center' }}>
          <ChatAvatar name={name} uri={item.side === 'BUYER' ? item.storeLogoUrl : item.buyerAvatarUrl} size={36} /><View style={{ flex: 1, gap: 5 }}><View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Text numberOfLines={1} style={{ flexShrink: 1, color: colors.text, fontWeight: '700', fontSize: 12 }}>{name}</Text>{item.side === 'BUYER' && item.isVerified && <BadgeCheck size={12} color={colors.primary} />}</View><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 11 }}>{item.lastMessageText || 'Bắt đầu cuộc trò chuyện'}</Text></View>
          <View style={{ gap: 8, alignItems: 'flex-end' }}><Text style={{ fontSize: 9, color: colors.muted }}>{new Date(item.lastMessageAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</Text>{item.unreadCount > 0 && <Text style={{ borderRadius: 10, backgroundColor: colors.primary, color: '#fff', minWidth: 18, padding: 3, textAlign: 'center', fontSize: 10 }}>{item.unreadCount > 99 ? '99+' : item.unreadCount}</Text>}</View>
        </Pressable>; })}
        {inbox.loading || inbox.loadingMore ? <ActivityIndicator color={colors.primary} style={{ margin: 20 }} /> : !inbox.items.length && <Text style={{ color: colors.muted, padding: 20, textAlign: 'center' }}>{inbox.search ? 'Không tìm thấy cuộc trò chuyện.' : 'Chưa có tin nhắn. Hãy mở cửa hàng để trò chuyện với shop.'}</Text>}
        {!!inbox.error && <Pressable onPress={() => void inbox.load()}><Text style={{ padding: 12, color: colors.primary }}>{inbox.error} · Thử lại</Text></Pressable>}
        {inbox.hasMore && !inbox.loadingMore && <Pressable onPress={() => void inbox.load(true)}><Text style={{ padding: 12, color: colors.primary, textAlign: 'center' }}>Tải thêm cuộc trò chuyện</Text></Pressable>}
      </ScrollView>
    </View>}
    {(wide || selected || opening) && <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>{opening ? <ActivityIndicator style={{ flex: 1 }} color={colors.primary} /> : selected ? <ChatThread key={selected.id} conversation={selected} request={request} onConversation={update} onBack={!wide ? () => setSelected(null) : undefined} onShop={() => onShop(selected)} onContext={onContext} initialContext={selected.storeId === initialStoreId || selected.id === initialConversationId ? initialContext : undefined} actionRequest={action} /> : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 20 }}><MessageCircle size={40} color={colors.primary} /><Text style={{ color: colors.muted }}>{error || 'Chọn cuộc trò chuyện để bắt đầu nhắn tin'}</Text></View>}</View>}
    {wide && width >= 1150 && selected?.side === 'BUYER' && <ShopPanel conversation={selected} request={request} onShop={() => onShop(selected)} onContext={onContext} onAction={type => setAction({ type, key: Date.now() })} />}
  </View>;
}
function ShopPanel({ conversation, request, onShop, onContext, onAction }: { conversation: ChatConversation; request: ChatTransport; onShop: () => void; onContext: (item: ChatContext) => void; onAction: (type: ChatContextType) => void }) {
  const [items, setItems] = useState<ChatContext[]>([]);
  useEffect(() => { let alive = true; setItems([]); void request('GET', `/chat/conversations/${conversation.id}/context?type=product&pageSize=3`).then(result => { const page = result as ChatContextPage; if (alive && Array.isArray(page.items)) setItems(page.items); }).catch(() => {}); return () => { alive = false; }; }, [request, conversation.id]);
  return <ScrollView style={{ width: 235, flexGrow: 0, borderLeftWidth: 1, borderColor: colors.border }} contentContainerStyle={{ padding: 14, gap: 18 }}>
    <View style={{ alignItems: 'center', gap: 8 }}><ChatAvatar uri={conversation.storeLogoUrl} name={conversation.storeName} size={54} /><Text style={{ color: colors.text, fontWeight: '700', textAlign: 'center', fontSize: 13 }}>{conversation.storeName} {conversation.isVerified ? '✓' : ''}</Text><Text style={{ fontSize: 11, color: colors.muted }}>Thông tin cửa hàng</Text><Pressable onPress={onShop} style={{ borderWidth: 1, borderColor: colors.primary, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 5 }}><Text style={{ color: colors.primary, fontSize: 11 }}>Xem shop ›</Text></Pressable></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{([{ type: 'order', label: 'Đơn hàng', Icon: ReceiptText }, { type: 'voucher', label: 'Voucher', Icon: TicketPercent }, { type: 'product', label: 'Sản phẩm', Icon: Package }] as const).map(({ type, label, Icon }) => <Pressable key={type} onPress={() => onAction(type)} style={{ alignItems: 'center', gap: 7, padding: 4 }}><Icon size={18} color={colors.primary} /><Text style={{ color: colors.text, fontSize: 10 }}>{label}</Text></Pressable>)}</View>
    <View style={{ gap: 9 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>Sản phẩm của shop</Text><Pressable onPress={() => onAction('product')}><Text style={{ color: colors.primary, fontSize: 10 }}>Xem tất cả ›</Text></Pressable></View>{items.map(item => <ChatContextCard key={item.id} item={item} compact onPress={() => onContext(item)} />)}</View>
  </ScrollView>;
}
