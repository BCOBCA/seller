import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Star, X } from 'lucide-react-native';
import { Button } from '../ui';
import { replyError, type SellerReview } from '../../features/reviews';
import { colors, sectionHeading, ui } from '../../theme';

export function ReviewReplyDialog({ review, busy, error, onClose, onSubmit }: {
  review: SellerReview; busy: boolean; error?: string; onClose: () => void; onSubmit: (content: string) => void;
}) {
  const [content, setContent] = useState(review.reply?.content ?? '');
  const validation = replyError(content);
  const close = () => { if (!busy) onClose(); };
  return <Modal visible transparent animationType="fade" onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng popup phản hồi" disabled={busy} onPress={close} style={StyleSheet.absoluteFill} />
      <View accessibilityViewIsModal style={styles.panel}>
        <View style={ui.between}><Text {...sectionHeading} style={styles.title}>{review.reply ? 'Sửa phản hồi' : 'Phản hồi đánh giá'}</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng phản hồi" disabled={busy} onPress={close} style={styles.close}><X size={20} color={colors.muted} /></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
          <View style={styles.quote}><View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}><Text style={styles.name}>{review.displayName}</Text><View accessible accessibilityRole="image" accessibilityLabel={`${review.rating} trên 5 sao`} style={{ flexDirection: 'row', gap: 3 }}>{[1, 2, 3, 4, 5].map(star => <Star key={star} aria-hidden={true} size={16} color={star <= review.rating ? '#EAA924' : '#D7D8DF'} fill={star <= review.rating ? '#EAA924' : 'transparent'} />)}</View></View><Text style={styles.body}>{review.content}</Text></View>
          <Text style={styles.name}>Phản hồi của cửa hàng</Text>
          <TextInput accessibilityLabel="Nội dung phản hồi" multiline autoFocus value={content} onChangeText={setContent} editable={!busy} maxLength={2000} placeholder="Cảm ơn và giải đáp trải nghiệm của khách hàng…" placeholderTextColor={colors.muted} style={styles.input} />
          <Text style={styles.counter}>{content.length}/2.000</Text>
          <Text style={styles.help}>Phản hồi hiển thị công khai dưới đánh giá. Không chia sẻ thông tin cá nhân của khách hàng.</Text>
          {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
        </ScrollView>
        <View style={styles.actions}><Button title="Để sau" secondary disabled={busy} onPress={close} /><Button title={busy ? 'Đang gửi…' : review.reply ? 'Lưu phản hồi' : 'Gửi phản hồi'} disabled={busy || !!validation} onPress={() => { if (!validation) onSubmit(content.trim()); }} /></View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(22,25,39,.4)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  panel: { width: '100%', maxWidth: 560, maxHeight: '90%', padding: 20, gap: 14, backgroundColor: colors.surface, borderRadius: 14 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text }, close: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  quote: { padding: 12, gap: 6, backgroundColor: colors.background, borderRadius: 8 }, name: { fontSize: 13, fontWeight: '600', color: colors.text }, body: { fontSize: 13, lineHeight: 21, color: colors.text },
  input: { minHeight: 128, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, color: colors.text, fontSize: 14, lineHeight: 22, textAlignVertical: 'top' },
  counter: { color: colors.muted, fontSize: 11, textAlign: 'right' }, help: { color: colors.muted, fontSize: 12, lineHeight: 19 }, actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 },
});
