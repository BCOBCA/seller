import { ApiError } from '../services/client';

export type ReviewReply = { content: string; storeName: string; updatedAt: string };
export type SellerReview = {
  id: string; productId: string; productName: string; productImageUrl: string | null;
  variantName: string; orderId?: string | null; orderCode: string; displayName: string; rating: number;
  content: string; imageUrls: string[]; createdAt: string; revision: string; reply: ReviewReply | null;
};
export type ReviewFilters = { rating: number | null; replied: boolean | null; search: string; from: string; to: string };
export type ReviewPage = { items: SellerReview[]; page: number; totalPages: number; totalItems: number };
export const emptyReviewFilters: ReviewFilters = { rating: null, replied: null, search: '', from: '', to: '' };

function text(value: unknown): string {
  if (typeof value !== 'string') throw new ApiError('Dữ liệu đánh giá không hợp lệ.');
  return value;
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError('Dữ liệu đánh giá không hợp lệ.');
  return value as Record<string, unknown>;
}
const image = (value: string) => /^https?:\/\//i.test(value) ? value : '';
function date(value: unknown) {
  const result = text(value);
  if (!Number.isFinite(Date.parse(result))) throw new ApiError('Ngày đánh giá không hợp lệ.');
  return result;
}
export function mapReviewPage(value: unknown): ReviewPage {
  const data = object(value);
  if (!Array.isArray(data.items) || ![data.page, data.totalPages, data.totalItems].every(v => Number.isSafeInteger(v) && Number(v) >= 0)) throw new ApiError('Danh sách đánh giá không hợp lệ.');
  return { page: Number(data.page), totalPages: Number(data.totalPages), totalItems: Number(data.totalItems), items: data.items.map(value => {
    const r = object(value);
    if (!Number.isInteger(r.rating) || Number(r.rating) < 1 || Number(r.rating) > 5 || !Array.isArray(r.imageUrls)) throw new ApiError('Số sao đánh giá không hợp lệ.');
    const reply = r.reply == null ? null : object(r.reply);
    return {
      id: text(r.id), productId: text(r.productId), productName: text(r.productName), productImageUrl: r.productImageUrl == null ? null : image(text(r.productImageUrl)),
      variantName: text(r.variantName), orderId: r.orderId == null ? null : text(r.orderId), orderCode: text(r.orderCode), displayName: text(r.displayName), rating: Number(r.rating), content: text(r.content),
      imageUrls: r.imageUrls.map(value => image(text(value))).filter(Boolean), createdAt: date(r.createdAt), revision: text(r.revision),
      reply: reply ? { content: text(reply.content), storeName: text(reply.storeName), updatedAt: date(reply.updatedAt) } : null,
    };
  }) };
}

function dateBoundary(value: string, end: boolean): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value) throw new Error('Nhập ngày theo dạng YYYY-MM-DD.');
  return `${value}T${end ? '23:59:59.999' : '00:00:00'}+07:00`;
}
export function reviewQuery(filters: ReviewFilters, page: number) {
  const query = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (filters.rating != null) query.set('rating', String(filters.rating));
  if (filters.replied != null) query.set('replied', String(filters.replied));
  if (filters.search.trim()) query.set('search', filters.search.trim());
  if (filters.from) query.set('from', dateBoundary(filters.from, false));
  if (filters.to) query.set('to', dateBoundary(filters.to, true));
  if (filters.from && filters.to && filters.from > filters.to) throw new Error('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
  return query.toString();
}
export function replyError(content: string) {
  return !content.trim() ? 'Nhập nội dung phản hồi.' : content.trim().length > 2000 ? 'Phản hồi tối đa 2.000 ký tự.' : null;
}
