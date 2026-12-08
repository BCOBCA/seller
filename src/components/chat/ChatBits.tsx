/* Async chat subscriptions reset loading/draft state when their external selection changes. */
/* eslint-disable react-hooks/set-state-in-effect */
import { createElement, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, CheckCheck, Image as ImageIcon, Package, Play, Search, X } from 'lucide-react-native';
import { colors, money } from '../../theme';
import { chatError, chatRead, type ChatAttachment, type ChatContext, type ChatContextPage, type ChatContextType, type ChatConversation, type ChatMessage, type ChatTransport } from '../../features/chat';

export function ChatAvatar({ uri, name, size = 34 }: { uri: string; name: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FAFAFC', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
    {uri ? <Image source={{ uri }} resizeMode="cover" style={{ width: size, height: size }} /> : <Text style={{ fontSize: size * .38, fontWeight: '700', color: colors.text }}>{name.trim().slice(0, 1).toUpperCase() || 'S'}</Text>}
  </View>;
}
export function ChatIconButton({ label, children, onPress, disabled }: { label: string; children: React.ReactNode; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} hitSlop={3}
    style={({ pressed }) => ({ minWidth: 32, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 8, opacity: disabled ? .35 : pressed ? .6 : 1 })}>{children}</Pressable>;
}
export function ChatContextCard({ item, onPress, compact = false }: { item: ChatContext; onPress?: () => void; compact?: boolean }) {
  return <Pressable accessibilityRole={onPress ? 'link' : undefined} accessibilityLabel={item.name} onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', gap: 9, alignItems: 'center', padding: compact ? 7 : 10, backgroundColor: '#FAFAFC', borderWidth: 1, borderColor: colors.border, borderRadius: 10, minWidth: 0 }}>
    {item.imageUrl ? <Image source={{ uri: item.imageUrl }} resizeMode="cover" style={{ width: compact ? 38 : 46, height: compact ? 38 : 46, borderRadius: 7 }} /> : <View style={{ width: 38, height: 38, borderRadius: 7, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' }}><Package size={20} color={colors.primary} /></View>}
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text numberOfLines={2} style={{ fontSize: 11, fontWeight: '600', color: colors.text }}>{item.name}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>{item.price != null && <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '700' }}>{money(item.price)}</Text>}{item.originalPrice != null && item.price != null && item.originalPrice > item.price && <Text style={{ fontSize: 10, textDecorationLine: 'line-through', color: colors.muted }}>{money(item.originalPrice)}</Text>}</View>
      {!!item.status && <Text style={{ fontSize: 10, color: colors.muted }}>{item.status}</Text>}
    </View>
  </Pressable>;
}
export function ChatBubble({ message, conversation, onMedia, onContext }: { message: ChatMessage; conversation: ChatConversation; onMedia: (value: ChatAttachment) => void; onContext: (value: ChatContext) => void }) {
  const own = message.senderSide === conversation.side;
  const otherName = conversation.side === 'BUYER' ? conversation.storeName : conversation.buyerName;
  const otherAvatar = conversation.side === 'BUYER' ? conversation.storeLogoUrl : conversation.buyerAvatarUrl;
  const seen = own && chatRead(message, conversation);
  const time = new Date(message.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
  return <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 7, justifyContent: own ? 'flex-end' : 'flex-start', paddingVertical: 6 }}>
    {!own && <ChatAvatar uri={otherAvatar} name={otherName} size={26} />}
    <View style={{ maxWidth: '82%', minWidth: 46, alignItems: own ? 'flex-end' : 'flex-start', gap: 4 }}>
      {(!!message.text || !!message.context) && <View style={{ paddingHorizontal: 11, paddingVertical: 9, backgroundColor: own ? '#FFE9E9' : '#F5F5F8', borderWidth: own ? 0 : 1, borderColor: '#EEEEF2', borderRadius: 13, borderBottomRightRadius: own ? 4 : 13, borderBottomLeftRadius: own ? 13 : 4, gap: 8 }}>
        {!!message.context && <ChatContextCard item={message.context} onPress={() => onContext(message.context!)} compact />}
        {!!message.text && <Text selectable style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>{message.text}</Text>}
      </View>}
      {!!message.attachments.length && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, maxWidth: 294 }}>
        {message.attachments.map(attachment => <Pressable key={attachment.id} accessibilityRole="button" accessibilityLabel={attachment.type === 'video' ? 'Xem video' : 'Xem ảnh'} onPress={() => onMedia(attachment)} style={{ width: 84, height: 84, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
          {attachment.type === 'image' || attachment.thumbnailUrl ? <Image source={{ uri: attachment.type === 'image' ? attachment.url : attachment.thumbnailUrl! }} resizeMode="cover" style={StyleSheet.absoluteFill} /> : <ImageIcon size={22} color={colors.muted} />}
          {attachment.type === 'video' && <View style={{ padding: 7, borderRadius: 20, backgroundColor: '#00000077' }}><Play size={18} fill="#FFF" color="#FFF" /></View>}
        </Pressable>)}
      </View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ fontSize: 10, color: colors.muted }}>{time}</Text>{own && (seen ? <CheckCheck accessibilityLabel="Đã xem" size={13} color={colors.primary} /> : <Check accessibilityLabel="Đã gửi" size={12} color={colors.muted} />)}</View>
    </View>
  </View>;
}
export function ChatMediaViewer({ value, onClose }: { value: ChatAttachment | null; onClose: () => void }) {
  return <Modal visible={!!value} transparent animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: '#111111E8', padding: 16, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{ position: 'absolute', top: 16, right: 16, zIndex: 2 }}><ChatIconButton label="Đóng ảnh/video" onPress={onClose}><X color="#FFF" size={26} /></ChatIconButton></View>
    {value && (value.type === 'image' ? <Image source={{ uri: value.url }} resizeMode="contain" style={{ width: '100%', height: '85%' }} />
      : Platform.OS === 'web' ? createElement('video', { src: value.url, controls: true, playsInline: true, style: { maxWidth: '100%', maxHeight: '85%', borderRadius: 10 } })
        : <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(value.url)} style={{ padding: 20, backgroundColor: '#FFFFFF', borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Play color={colors.primary} size={24} /><Text>Mở video</Text></Pressable>)}
  </View></Modal>;
}
export function ChatChoices({ type, conversationId, request, onClose, onSelect }: { type: ChatContextType; conversationId: string; request: ChatTransport; onClose: () => void; onSelect: (value: ChatContext) => void }) {
  const [search, setSearch] = useState(''), [page, setPage] = useState(1), [items, setItems] = useState<ChatContext[]>([]), [hasMore, setHasMore] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const [debounced, setDebounced] = useState('');
  useEffect(() => { const timer = setTimeout(() => { if (search.trim() !== debounced) { setDebounced(search.trim()); setPage(1); setItems([]); } }, 300); return () => clearTimeout(timer); }, [search, debounced]);
  useEffect(() => {
    let active = true; setBusy(true); setError('');
    request('GET', `/chat/conversations/${conversationId}/context?type=${type}&page=${page}&pageSize=12&search=${encodeURIComponent(debounced)}`).then(value => {
      const data = value as ChatContextPage;
      if (!Array.isArray(data.items)) throw new Error('Không tải được danh sách.');
      if (active) { setItems(previous => page === 1 ? data.items : [...previous, ...data.items]); setHasMore(data.page < data.totalPages); }
    }).catch(e => { if (active) setError(chatError(e)); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [request, conversationId, type, page, debounced, revision]);
  const title = type === 'product' ? 'Chọn sản phẩm' : type === 'order' ? 'Chọn đơn hàng' : 'Chọn voucher';
  return <Modal transparent visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1, backgroundColor: '#24242B66', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
    <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 430, maxHeight: '85%', backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{title}</Text><ChatIconButton label="Đóng chọn nội dung" onPress={onClose}><X size={20} color={colors.muted} /></ChatIconButton></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.background, borderRadius: 9, paddingHorizontal: 10 }}><Search size={16} color={colors.muted} /><TextInput accessibilityLabel="Tìm nội dung gửi" value={search} onChangeText={setSearch} placeholder="Tìm kiếm..." maxLength={100} style={{ flex: 1, height: 38, fontSize: 13, color: colors.text }} /></View>
      <ScrollView showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 9 }} onScroll={event => { const n = event.nativeEvent; if (n.contentSize.height - n.contentOffset.y - n.layoutMeasurement.height < 80 && hasMore && !busy && !error) setPage(p => p + 1); }} scrollEventThrottle={120}>
        {items.map(item => <ChatContextCard key={item.id} item={item} onPress={() => onSelect(item)} />)}
        {busy && <ActivityIndicator color={colors.primary} style={{ padding: 16 }} />}
        {!!error && <Pressable accessibilityRole="button" onPress={() => setRevision(n => n + 1)} style={{ padding: 14 }}><Text style={{ color: colors.primary }}>{error} · Thử lại</Text></Pressable>}
        {!busy && !error && !items.length && <Text style={{ color: colors.muted, textAlign: 'center', padding: 24 }}>Chưa có nội dung phù hợp.</Text>}
        {hasMore && !busy && !error && <Pressable accessibilityRole="button" onPress={() => setPage(p => p + 1)} style={{ padding: 12 }}><Text style={{ color: colors.primary, textAlign: 'center' }}>Xem thêm</Text></Pressable>}
      </ScrollView>
    </View>
  </View></Modal>;
}
