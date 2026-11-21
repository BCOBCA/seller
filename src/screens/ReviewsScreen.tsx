import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Page } from '../components/ui';
import { SellerReviewsView } from '../components/reviews/SellerReviewsView';
import { ReviewReplyDialog } from '../components/reviews/ReviewReplyDialog';
import { emptyReviewFilters, reviewQuery, type ReviewFilters, type SellerReview } from '../features/reviews';
import { useReviews } from '../features/use-reviews';
import { useSeller } from '../features/store';
import { queryValue } from '../features/model';
import { api } from '../services/api';
import { ui } from '../theme';

export default function ReviewsScreen() {
  const { shop, stores, user } = useSeller();
  const params = useLocalSearchParams<{ storeId?: string | string[] }>();
  const requested = queryValue(params.storeId);
  const selected = requested ? stores.find(store => store.id === requested) : shop;
  if (!selected) return <Page title="Đánh giá sản phẩm" back action={<View />}><Text style={ui.error}>Không tìm thấy cửa hàng của bạn.</Text></Page>;
  return <ReviewsContent key={`${user?.id}/${selected.id}`} storeId={selected.id} storeName={selected.name} />;
}

function ReviewsContent({ storeId, storeName }: { storeId: string; storeName: string }) {
  const router = useRouter();
  const { shop, selectStore } = useSeller();
  const [filters, setFilters] = useState<ReviewFilters>(emptyReviewFilters);
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<SellerReview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const active = useRef(true);
  const pending = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const state = useReviews(storeId, reviewQuery(filters, page));
  const openRelated = async (item: SellerReview, target: 'product' | 'order') => {
    const id = target === 'product' ? item.productId : item.orderId;
    if (!id) return;
    try {
      if (shop.id !== storeId) await selectStore(storeId);
      router.push(target === 'product' ? { pathname: '/product/[id]', params: { id } } : { pathname: '/order/[id]', params: { id } });
    } catch (reason) {
      if (active.current) setError(reason instanceof Error ? reason.message : 'Không mở được trang liên quan.');
    }
  };
  const submit = async (content: string) => {
    if (!review || pending.current) return;
    pending.current = true;
    setBusy(true); setError('');
    try {
      await api.put(`/seller/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(review.id)}/reply`, { content, expectedRevision: review.revision });
      if (!active.current) return;
      setReview(undefined); setSuccess('Phản hồi đã được đăng và gửi thông báo đến người mua.'); state.reload();
    } catch (reason) {
      if (active.current) { setError(reason instanceof Error ? reason.message : 'Chưa gửi được phản hồi.'); state.reload(); }
    } finally { pending.current = false; if (active.current) setBusy(false); }
  };
  return <Page title="Đánh giá sản phẩm" subtitle={storeName} back maxWidth={1160} action={<View />}>
    {!!success && <Text accessibilityLiveRegion="polite" style={ui.small}>{success}</Text>}
    {!!error && !review && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    <SellerReviewsView data={state.data} loading={state.loading} error={state.error} filters={filters} onFilter={next => { setFilters(next); setPage(1); }} page={page} onPage={setPage} onReply={next => { setReview(next); setError(''); setSuccess(''); }} onRetry={state.reload} onProduct={item => { void openRelated(item, 'product'); }} onOrder={item => { void openRelated(item, 'order'); }} />
    {review && <ReviewReplyDialog key={review.id} review={review} busy={busy} error={error} onClose={() => { if (!pending.current) setReview(undefined); }} onSubmit={content => { void submit(content); }} />}
  </Page>;
}
