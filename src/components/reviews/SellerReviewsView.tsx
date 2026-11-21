import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Star } from 'lucide-react-native';
import { Button, EmptyState } from '../ui';
import { colors, dateTime, ui } from '../../theme';
import { type ReviewFilters, type ReviewPage, type SellerReview, reviewQuery } from '../../features/reviews';

type Props = { data?: ReviewPage; loading: boolean; error?: string; filters: ReviewFilters; onFilter: (filters: ReviewFilters) => void; page: number; onPage: (page: number) => void; onReply: (review: SellerReview) => void; onRetry: () => void; onProduct: (review: SellerReview) => void; onOrder: (review: SellerReview) => void };
export function SellerReviewsView({ data, loading, error, filters, onFilter, page, onPage, onReply, onRetry, onProduct, onOrder }: Props) {
  const [search, setSearch] = useState(filters.search);
  const [from, setFrom] = useState(filters.from);
  const [to, setTo] = useState(filters.to);
  const [filterError, setFilterError] = useState('');
  const wide = useWindowDimensions().width >= 900;
  const apply = () => {
    const next = { ...filters, search, from, to };
    try { reviewQuery(next, 1); setFilterError(''); onFilter(next); }
    catch (reason) { setFilterError(reason instanceof Error ? reason.message : 'Bộ lọc không hợp lệ.'); }
  };
  return <View style={{ gap: 16 }}>
    <View style={styles.panel}>
      <View style={styles.tabs}>{([{ label: 'Tất cả', value: null }, { label: 'Chưa phản hồi', value: false }, { label: 'Đã phản hồi', value: true }] as const).map(tab => <Pressable key={tab.label} accessibilityRole="tab" accessibilityState={{ selected: filters.replied === tab.value }} onPress={() => onFilter({ ...filters, replied: tab.value })} style={[styles.tab, filters.replied === tab.value && styles.activeTab]}><Text style={[styles.tabLabel, filters.replied === tab.value && { color: colors.primaryInk }]}>{tab.label}</Text></Pressable>)}</View>
      <View style={styles.ratingRow}><Text style={styles.label}>Số sao</Text>{[null, 5, 4, 3, 2, 1].map(rating => <Pressable key={rating ?? 'all'} accessibilityRole="button" accessibilityLabel={rating ? `Lọc ${rating} sao` : 'Tất cả số sao'} accessibilityState={{ selected: filters.rating === rating }} onPress={() => onFilter({ ...filters, rating })} style={[styles.chip, filters.rating === rating && styles.activeChip]}><Text style={[styles.small, filters.rating === rating && { color: colors.primaryInk, fontWeight: '600' }]}>{rating ? `${rating} sao` : 'Tất cả'}</Text>{rating != null && <Star size={12} fill="#EAA924" color="#EAA924" />}</Pressable>)}</View>
      <View style={styles.filters}>
        <TextInput accessibilityLabel="Tìm đánh giá" placeholder="Tên sản phẩm, mã đơn hoặc người mua" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} onSubmitEditing={apply} maxLength={200} style={[styles.input, { flexGrow: 1, flexBasis: wide ? 270 : '100%' }]} />
        <View style={styles.dateField}><Text style={styles.small}>Từ ngày</Text><TextInput accessibilityLabel="Đánh giá từ ngày" placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} value={from} onChangeText={setFrom} maxLength={10} style={styles.input} /></View>
        <View style={styles.dateField}><Text style={styles.small}>Đến ngày</Text><TextInput accessibilityLabel="Đánh giá đến ngày" placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} value={to} onChangeText={setTo} maxLength={10} style={styles.input} /></View>
        <Button compact title="Áp dụng" onPress={apply} />
      </View>
      {!!filterError && <Text accessibilityRole="alert" style={ui.error}>{filterError}</Text>}
      <View style={ui.between}><Text style={styles.muted}>{data ? `${data.totalItems} đánh giá phù hợp` : 'Danh sách đánh giá'} · Mới nhất trước</Text><Pressable accessibilityRole="button" onPress={() => { setSearch(''); setFrom(''); setTo(''); setFilterError(''); onFilter({ rating: null, replied: null, search: '', from: '', to: '' }); }} style={styles.reset}><Text style={styles.link}>Xóa bộ lọc</Text></Pressable></View>
    </View>
    {loading ? <View accessibilityLabel="Đang tải đánh giá" style={styles.panel}><ActivityIndicator color={colors.primary} /></View> : error ? <View style={styles.panel}><Text accessibilityRole="alert" style={ui.error}>{error}</Text><Button title="Thử lại" secondary onPress={onRetry} /></View> : !data?.items.length ? <EmptyState title="Chưa có đánh giá phù hợp" message="Đánh giá của khách sẽ xuất hiện sau khi nhận hàng. Thử thay đổi bộ lọc nếu cần." /> : data.items.map(review => <View key={review.id} style={styles.panel}>
      <View style={styles.cardHead}><View style={{ flex: 1, minWidth: 0, gap: 6 }}><Text style={styles.buyer}>{review.displayName}</Text><View accessibilityLabel={`${review.rating} trên 5 sao`} style={styles.stars}>{[1,2,3,4,5].map(star => <Star key={star} size={15} color={star <= review.rating ? '#EAA924' : '#D7D8DF'} fill={star <= review.rating ? '#EAA924' : 'transparent'} />)}<Text style={styles.small}>{dateTime(review.createdAt)}</Text></View></View><Text style={[styles.badge, review.reply ? styles.replied : styles.awaiting]}>{review.reply ? 'Đã phản hồi' : 'Chưa phản hồi'}</Text></View>
      <Text style={styles.content}>{review.content}</Text>
      {!!review.imageUrls.length && <View style={styles.photos}>{review.imageUrls.map(url => <Image key={url} source={{ uri: url }} accessibilityLabel="Ảnh đánh giá của khách" style={styles.photo} />)}</View>}
      <View style={styles.product}>{review.productImageUrl ? <Image source={{ uri: review.productImageUrl }} style={styles.productImage} /> : <View style={styles.productImage}><Star size={20} color={colors.muted} /></View>}<View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text numberOfLines={2} style={styles.label}>{review.productName}</Text>{!!review.variantName && <Text style={styles.small}>Phân loại: {review.variantName}</Text>}<Text selectable style={styles.small}>Đơn hàng: {review.orderCode}</Text></View></View>
      {review.reply && <View style={styles.reply}><Text style={styles.label}>Phản hồi của {review.reply.storeName}</Text><Text style={styles.content}>{review.reply.content}</Text><Text style={styles.small}>{dateTime(review.reply.updatedAt)}</Text></View>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
        <Button compact secondary title="Xem sản phẩm" onPress={() => onProduct(review)} />
        <Button compact secondary title="Xem đơn hàng" disabled={!review.orderId} onPress={() => onOrder(review)} />
        <Button compact secondary={!!review.reply} title={review.reply ? 'Sửa phản hồi' : 'Phản hồi'} onPress={() => onReply(review)} />
      </View>
    </View>)}
    {!!data && data.totalPages > 1 && <View style={styles.pagination}><Button compact secondary title="Trang trước" disabled={page <= 1 || loading} onPress={() => onPage(page - 1)} /><Text style={styles.small}>Trang {page}/{data.totalPages}</Text><Button compact secondary title="Trang sau" disabled={page >= data.totalPages || loading} onPress={() => onPage(page + 1)} /></View>}
  </View>;
}

const styles = StyleSheet.create({
  muted: { fontSize: 12, lineHeight: 19, color: colors.muted },
  panel: { padding: 18, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, gap: 14 }, tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, borderBottomWidth: 1, borderBottomColor: colors.border }, tab: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' }, activeTab: { borderBottomColor: colors.primary }, tabLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  ratingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }, chip: { flexDirection: 'row', gap: 5, minHeight: 44, alignItems: 'center', paddingHorizontal: 12, borderRadius: 7, borderWidth: 1, borderColor: colors.border }, activeChip: { backgroundColor: colors.primarySoft, borderColor: '#F3AAA6' },
  label: { fontSize: 12, lineHeight: 18, fontWeight: '600', color: colors.text }, small: { fontSize: 11, lineHeight: 17, color: colors.muted }, filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 10 }, dateField: { flexGrow: 1, flexBasis: 130, gap: 5 }, input: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 7, paddingHorizontal: 10, color: colors.text, fontSize: 12 },
  reset: { minHeight: 44, justifyContent: 'center' }, link: { fontSize: 12, color: colors.primaryInk, fontWeight: '600' }, cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 }, buyer: { color: colors.text, fontSize: 14, fontWeight: '700' }, stars: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }, badge: { fontSize: 10, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20, overflow: 'hidden' }, replied: { backgroundColor: colors.greenSoft, color: colors.green }, awaiting: { backgroundColor: colors.amberSoft, color: colors.amber },
  content: { fontSize: 13, lineHeight: 22, color: colors.text }, photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, photo: { width: 72, height: 72, borderRadius: 7 }, product: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12, borderRadius: 8, backgroundColor: '#F8F8FA' }, productImage: { width: 48, height: 48, borderRadius: 6, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }, reply: { borderLeftWidth: 3, borderLeftColor: colors.primary, padding: 12, backgroundColor: '#FFF7F6', gap: 6, borderRadius: 5 }, pagination: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 12 },
});
