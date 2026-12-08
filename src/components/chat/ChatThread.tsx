/* Async chat subscriptions reset loading/draft state when their external selection changes. */
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, BadgeCheck, ImagePlus, Package, PlusCircle, ReceiptText, Send, Smile, Store, TicketPercent, Video, X } from 'lucide-react-native';
import { colors } from '../../theme';
import { chatAttempt, chatError, newChatId, type ChatAttachment, type ChatContext, type ChatContextType, type ChatConversation, type ChatTransport, type ChatUpload } from '../../features/chat';
import { useChatThread } from '../../features/use-chat';
import { ChatAvatar, ChatBubble, ChatChoices, ChatContextCard, ChatIconButton, ChatMediaViewer } from './ChatBits';

type Props = { conversation: ChatConversation; request: ChatTransport; onConversation: (value: ChatConversation) => void; onBack?: () => void;
  onShop: () => void; onContext: (value: ChatContext) => void; initialContext?: { type: ChatContextType; id: string }; actionRequest?: { type: ChatContextType; key: number } };

export function ChatThread({ conversation, request, onConversation, onBack, onShop, onContext, initialContext, actionRequest }: Props) {
  const { width } = useWindowDimensions();
  const thread = useChatThread(request, conversation, onConversation);
  const [text, setText] = useState(''), [uploads, setUploads] = useState<ChatUpload[]>([]), [uploading, setUploading] = useState(false), [localError, setLocalError] = useState('');
  const [context, setContext] = useState<ChatContext | null>(() => initialContext ? { ...initialContext, name: initialContext.type === 'order' ? 'Đơn hàng đang xem' : 'Sản phẩm đang xem', imageUrl: '', price: null, originalPrice: null, code: null, status: null } : null);
  const [choice, setChoice] = useState<ChatContextType | null>(null), [viewer, setViewer] = useState<ChatAttachment | null>(null), [emoji, setEmoji] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [inputHeight, setInputHeight] = useState(36), [inputWidth, setInputWidth] = useState(0);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const element = input.current as unknown as HTMLTextAreaElement | null;
    if (!element) return;
    // Measure from zero so deleting text also shrinks wrapped content.
    element.style.setProperty('scrollbar-width', 'none');
    element.style.height = '0px';
    const height = Math.max(36, Math.min(72, element.scrollHeight));
    element.style.height = `${height}px`;
    element.style.overflowY = element.scrollHeight > 72 ? 'auto' : 'hidden';
  }, [text, inputWidth]);
  const draftKey = useRef(newChatId()), mediaLock = useRef(false), alive = useRef(true);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null), nearBottom = useRef(true), metrics = useRef({ height: 0, offset: 0, viewport: 0 });
  const preserve = useRef<{ height: number; offset: number } | null>(null);
  const locked = uploading || thread.sending || !!thread.attempt;
  const otherName = conversation.side === 'BUYER' ? conversation.storeName : conversation.buyerName;
  const otherAvatar = conversation.side === 'BUYER' ? conversation.storeLogoUrl : conversation.buyerAvatarUrl;
  const lastMessage = thread.messages[thread.messages.length - 1];
  const pinned = [...thread.messages].reverse().find(message => message.context)?.context;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (actionRequest) setChoice(actionRequest.type); }, [actionRequest]);
  useEffect(() => {
    if (thread.acknowledged && thread.acknowledged === draftKey.current) {
      setText(''); setUploads([]); setContext(null); setLocalError(''); draftKey.current = newChatId();
    }
  }, [thread.acknowledged]);
  useEffect(() => {
    if (thread.active && nearBottom.current && lastMessage) void thread.markRead(lastMessage.id);
  // Read the latest rendered message when the visible thread refreshes or regains focus.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread.active, lastMessage?.id]);
  const older = async () => {
    if (!thread.hasOlder || thread.loadingOlder) return;
    preserve.current = { height: metrics.current.height, offset: metrics.current.offset }; await thread.loadOlder();
  };
  const chooseMedia = async (kind: 'image' | 'video') => {
    if (locked || mediaLock.current || !conversation.canSend) return; mediaLock.current = true; setLocalError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: kind === 'image' ? ['images'] : ['videos'], allowsMultipleSelection: true, selectionLimit: Math.max(1, 6 - uploads.length), quality: .85, videoMaxDuration: 120 });
      if (result.canceled || !alive.current) return;
      if (result.assets.length + uploads.length > 6) throw new Error('Mỗi tin nhắn được gửi tối đa 6 ảnh/video.');
      setUploading(true);
      for (const asset of result.assets) {
        if (!alive.current) break;
        const video = asset.type === 'video' || kind === 'video';
        const name = asset.fileName || `chat-${Date.now()}.${video ? 'mp4' : 'jpg'}`;
        const extension = name.split('.').pop()?.toLowerCase();
        const mime = asset.mimeType || (video ? extension === 'mov' ? 'video/quicktime' : extension === 'webm' ? 'video/webm' : 'video/mp4' : extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg');
        if (!['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'].includes(mime)) throw new Error('Hỗ trợ JPG, PNG, WebP, MP4, MOV và WebM.');
        if ((asset.fileSize ?? 0) > (video ? 25 : 5) * 1024 * 1024) throw new Error(video ? 'Video tối đa 25 MB, ngắn hơn 2 phút.' : 'Ảnh tối đa 5 MB.');
        const form = new FormData(); form.append('clientMessageId', draftKey.current);
        if (Platform.OS === 'web' && asset.file) form.append('file', asset.file, name);
        else form.append('file', { uri: asset.uri, name, type: mime } as unknown as Blob);
        const upload = await request('POST', `/chat/conversations/${conversation.id}/uploads`, form, 120000) as ChatUpload;
        if (!upload?.token || !upload.attachment?.url) throw new Error('Không nhận được tệp đã tải.');
        if (alive.current) setUploads(previous => [...previous, upload]);
      }
    } catch (e) { if (alive.current) setLocalError(chatError(e)); }
    finally { mediaLock.current = false; if (alive.current) setUploading(false); }
  };
  const send = () => {
    if (uploading || thread.sending || !conversation.canSend) return;
    try { setLocalError(''); nearBottom.current = true;
      nearBottom.current = true;
      void thread.send(thread.attempt ?? chatAttempt(draftKey.current, text, uploads.map(u => u.token), context ? { type: context.type, id: context.id } : null));
    } catch (e) { setLocalError(chatError(e)); }
  };
  return <View style={{ flex: 1, minWidth: 0, minHeight: 0, backgroundColor: colors.surface }}>
    <View style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 10, gap: 8, borderBottomWidth: 1, borderColor: colors.border }}>
      {onBack && <ChatIconButton label="Về danh sách tin nhắn" onPress={onBack}><ArrowLeft size={20} color={colors.text} /></ChatIconButton>}
      <ChatAvatar uri={otherAvatar} name={otherName} size={34} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 13, fontWeight: '700', color: colors.text }}>{otherName}</Text>{conversation.side === 'BUYER' && conversation.isVerified && <BadgeCheck size={14} color={colors.primary} />}</View><Text style={{ color: colors.muted, fontSize: 10 }}>{conversation.canSend ? 'Trao đổi trực tiếp với ' + (conversation.side === 'BUYER' ? 'shop' : 'khách hàng') : 'Cuộc trò chuyện chỉ xem'}</Text></View>
      {conversation.side === 'BUYER' && <Pressable accessibilityRole="link" accessibilityLabel="Xem shop đang trò chuyện" onPress={onShop} style={{ flexDirection: 'row', gap: 4, padding: 7, borderWidth: 1, borderColor: colors.border, borderRadius: 8 }}><Store size={13} color={colors.primary} />{width >= 600 && <Text style={{ color: colors.text, fontSize: 10 }}>Xem shop</Text>}</Pressable>}
    </View>
    {pinned && <View style={{ paddingHorizontal: 14, paddingTop: 10 }}><ChatContextCard item={pinned} onPress={() => onContext(pinned)} compact /></View>}
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 12, flexGrow: 1 }} scrollEventThrottle={80}
      onLayout={event => { metrics.current.viewport = event.nativeEvent.layout.height; }}
      onScroll={event => {
        const n = event.nativeEvent; metrics.current.offset = n.contentOffset.y;
        nearBottom.current = n.contentSize.height - n.contentOffset.y - n.layoutMeasurement.height < 70;
        if (nearBottom.current && lastMessage) void thread.markRead(lastMessage.id);
        if (n.contentOffset.y < 40 && n.contentSize.height > n.layoutMeasurement.height + 100) void older();
      }}
      onContentSizeChange={(_width, height) => {
        metrics.current.height = height;
        if (preserve.current && height > preserve.current.height) { scroll.current?.scrollTo({ y: preserve.current.offset + height - preserve.current.height, animated: false }); preserve.current = null; }
        else if (nearBottom.current) { scroll.current?.scrollToEnd({ animated: false }); if (lastMessage) void thread.markRead(lastMessage.id); }
      }}>
      {thread.loading && <ActivityIndicator accessibilityLabel="Đang tải tin nhắn" color={colors.primary} style={{ padding: 24 }} />}
      {thread.hasOlder && <Pressable accessibilityRole="button" disabled={thread.loadingOlder} onPress={() => void older()} style={{ padding: 10, alignSelf: 'center' }}><Text style={{ color: colors.muted, fontSize: 11 }}>{thread.loadingOlder ? 'Đang tải...' : 'Tin nhắn trước đó'}</Text></Pressable>}
      {!thread.loading && !thread.messages.length && <View style={{ flex: 1, minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 8 }}><ChatAvatar uri={otherAvatar} name={otherName} size={52} /><Text style={{ color: colors.text, fontWeight: '600', fontSize: 14 }}>{otherName}</Text><Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>Bắt đầu cuộc trò chuyện tại đây.</Text></View>}
      {thread.messages.map(message => <ChatBubble key={message.id} message={message} conversation={conversation} onMedia={setViewer} onContext={onContext} />)}
      {thread.attempt && !thread.messages.some(m => m.clientMessageId === thread.attempt!.clientMessageId && m.senderSide === conversation.side) && <View style={{ alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: '#FFF0F0', borderRadius: 12, padding: 10, gap: 5 }}><Text style={{ color: colors.text, fontSize: 12 }}>{thread.attempt.text || 'Nội dung đính kèm'}</Text><Text style={{ color: colors.muted, fontSize: 10 }}>{thread.sending ? 'Đang gửi...' : 'Chưa nhận được xác nhận'}</Text>{!thread.sending && <Pressable accessibilityRole="button" accessibilityLabel="Thử gửi lại tin nhắn" onPress={send}><Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Thử gửi lại</Text></Pressable>}</View>}
    </ScrollView>
    {!!(localError || thread.error) && <Pressable accessibilityRole="button" onPress={() => void thread.refresh()} style={{ paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#FFF4F4' }}><Text accessibilityRole="alert" style={{ color: '#B33139', fontSize: 11, lineHeight: 16 }}>{localError || thread.error}</Text></Pressable>}
    {!conversation.canSend && <Text style={{ padding: 12, fontSize: 12, color: colors.muted }}>Shop hiện không nhận tin nhắn mới.</Text>}
    {(width < 1150 || conversation.side === 'SHOP') && <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingTop: 8 }}>
      {([{ type: 'order', label: 'Đơn hàng', Icon: ReceiptText }, { type: 'voucher', label: 'Voucher', Icon: TicketPercent }, { type: 'product', label: 'Sản phẩm', Icon: Package }] as const).map(item => <Pressable key={item.type} accessibilityRole="button" disabled={locked || !conversation.canSend} onPress={() => setChoice(item.type)} style={{ flex: 1, minHeight: 34, borderWidth: 1, borderColor: colors.border, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}><item.Icon size={13} color={colors.primary} /><Text style={{ fontSize: 10, color: colors.text }}>{item.label}</Text></Pressable>)}
    </View>}
    {!!context && <View style={{ paddingHorizontal: 12, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ flex: 1 }}><ChatContextCard item={context} compact /></View><ChatIconButton label="Bỏ nội dung đính kèm" disabled={locked} onPress={() => setContext(null)}><X color={colors.muted} size={17} /></ChatIconButton></View>}
    {!!uploads.length && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 76, maxHeight: 76, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ padding: 10, gap: 8, alignItems: 'center' }}>{uploads.map(upload => <View key={upload.attachment.id} style={{ width: 56, height: 56, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.background }}>
      {upload.attachment.type === 'image' ? <Image source={{ uri: upload.attachment.url }} resizeMode="cover" style={{ width: 56, height: 56 }} /> : <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}><Video size={23} color={colors.primary} /></View>}
      {!locked && <Pressable accessibilityRole="button" accessibilityLabel="Bỏ tệp đính kèm" onPress={() => setUploads(previous => previous.filter(u => u.attachment.id !== upload.attachment.id))} style={{ position: 'absolute', top: 0, right: 0, padding: 3, backgroundColor: '#FFFFFFDD' }}><X size={12} color={colors.text} /></Pressable>}
    </View>)}</ScrollView>}
    {emoji && <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 14, paddingTop: 8 }}>{['😊', '❤️', '👍', '🙏', '🎉', '😍'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Chèn ${value}`} onPress={() => { setText(t => (t + value).slice(0, 4000)); setEmoji(false); }}><Text style={{ fontSize: 22 }}>{value}</Text></Pressable>)}</View>}
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, paddingHorizontal: 10, paddingVertical: 9, borderTopWidth: 1, borderColor: colors.border }}>
      <ChatIconButton label="Gửi sản phẩm hoặc đơn hàng" disabled={locked || !conversation.canSend} onPress={() => setChoice('product')}><PlusCircle color={colors.muted} size={19} /></ChatIconButton>
      <ChatIconButton label="Gửi ảnh" disabled={locked || !conversation.canSend || uploads.length >= 6} onPress={() => void chooseMedia('image')}><ImagePlus color={colors.muted} size={19} /></ChatIconButton>
      <ChatIconButton label="Gửi video" disabled={locked || !conversation.canSend || uploads.length >= 6} onPress={() => void chooseMedia('video')}><Video color={colors.muted} size={19} /></ChatIconButton>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', borderRadius: 18, backgroundColor: '#F3F3F7', paddingLeft: 11, minWidth: 0 }}>
        <TextInput ref={input} accessibilityLabel="Nhập tin nhắn" value={text} onChangeText={setText} editable={!locked && conversation.canSend} multiline numberOfLines={1} onLayout={event => setInputWidth(event.nativeEvent.layout.width)} onContentSizeChange={event => { if (Platform.OS !== 'web') setInputHeight(Math.max(36, Math.min(72, event.nativeEvent.contentSize.height))); }} scrollEnabled={inputHeight >= 72} maxLength={4000} placeholder={uploading ? 'Đang tải tệp...' : 'Nhập tin nhắn...'} placeholderTextColor={colors.muted} style={{ flex: 1, minWidth: 0, height: Platform.OS === 'web' ? 36 : text ? inputHeight : 36, minHeight: 36, maxHeight: 72, paddingVertical: 9, paddingHorizontal: 0, textAlignVertical: 'top', includeFontPadding: false, fontSize: 12, lineHeight: 18, color: colors.text }} />
        <ChatIconButton label="Chọn biểu tượng cảm xúc" disabled={locked || !conversation.canSend} onPress={() => setEmoji(!emoji)}><Smile color={colors.muted} size={18} /></ChatIconButton>
      </View>
      <ChatIconButton label={thread.attempt ? 'Thử gửi lại tin nhắn' : 'Gửi tin nhắn'} disabled={uploading || thread.sending || !conversation.canSend || !thread.attempt && !text.trim() && !uploads.length && !context} onPress={send}>{uploading || thread.sending ? <ActivityIndicator size="small" color={colors.primary} /> : <Send size={22} fill={colors.primary} color={colors.primary} />}</ChatIconButton>
    </View>
    {choice && <ChatChoices key={choice} type={choice} conversationId={conversation.id} request={request} onClose={() => setChoice(null)} onSelect={value => { setContext(value); setChoice(null); }} />}
    <ChatMediaViewer value={viewer} onClose={() => setViewer(null)} />
  </View>;
}
