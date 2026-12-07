export type AffiliatePage<T> = { items: T[]; page: number; pageSize: number; totalItems: number; totalPages: number };
export type ManagedAffiliateProduct = { id: string; name: string; imageUrl: string; categoryName: string; storeId: string; storeName: string; price: number; enabled: boolean; shopCommissionRate: number; platformCommissionRate: number; commissionRate: number; suspended: boolean; suspensionReason: string; revision: number; orderCount: number; shopCommissionAmount: number; platformFeeRate: number; estimatedShopNet: number };
export type AffiliateSummary = { productCount: number; orderCount: number; sales: number; pendingShopCommission: number; settledShopCommission: number };
export type AffiliateProductFilters = { search: string; status: string; categoryId: string; commissionRange: string; sort: string };
export const defaultAffiliateProductFilters: AffiliateProductFilters = { search: '', status: '', categoryId: '', commissionRange: '', sort: 'newest' };
export function affiliateProductsPath(storeId: string, filters: AffiliateProductFilters, page: number) {
  const query = new URLSearchParams({ storeId, page: String(page), pageSize: '20', sort: filters.sort });
  if (filters.search.trim()) query.set('search', filters.search.trim());
  if (filters.status) query.set('status', filters.status);
  if (filters.categoryId) query.set('categoryId', filters.categoryId);
  if (filters.commissionRange) { const [min, max] = filters.commissionRange.split('-'); query.set('minCommissionRate', min); query.set('maxCommissionRate', max); }
  return `/seller/affiliate/products?${query}`;
}
export type AffiliateOrder = { id: string; orderId: string; orderCode: string; productName: string; quantity: number; baseAmount: number; shopCommissionRate: number; shopCommissionAmount: number; platformCommissionAmount: number; status: string; orderStatus: string; createdAt: string; expectedSettlementAt: string | null; reversedShopAmount: number; reversedPlatformAmount: number };
export function affiliateRate(text: string): number {
  if (!text.trim()) throw new Error('Nhập tỷ lệ hoa hồng shop lớn hơn 0% và tối đa 15%.');
  const percent = Number(text.replace(',', '.'));
  if (!Number.isFinite(percent) || percent <= 0 || percent > 15) throw new Error('Tỷ lệ hoa hồng shop phải lớn hơn 0% và tối đa 15%.');
  return percent/100;
}
export function enrollmentRequest(productIds: string[], enabled: boolean, rate: string) {
  if (!productIds.length) throw new Error('Chọn ít nhất một sản phẩm.');
  return { productIds: [...new Set(productIds)], enabled, shopCommissionRate: enabled ? affiliateRate(rate) : 0 };
}
export function readAffiliatePage<T>(value: unknown): AffiliatePage<T> {
  const data = value as AffiliatePage<T> | null;
  if (!data || !Array.isArray(data.items) || !Number.isInteger(data.page) || !Number.isInteger(data.pageSize)) throw new Error('Dữ liệu Affiliate không hợp lệ.');
  return data;
}
export function readAffiliateSummary(value: unknown): AffiliateSummary {
  const data = value as AffiliateSummary | null;
  if (!data || !['productCount','orderCount','sales','pendingShopCommission','settledShopCommission'].every(key => typeof data[key as keyof AffiliateSummary] === 'number')) throw new Error('Không tải được tổng quan Affiliate.');
  return data;
}
export const affiliateStatuses: Record<string,string> = { AWAITING_PAYMENT: 'Chờ thanh toán',AWAITING_DELIVERY: 'Chờ hoàn thành đơn',PENDING: 'Chờ quyết toán',APPROVED: 'Đã quyết toán',PAID: 'Đã chi trả',CANCELLED: 'Đã hủy',REVERSED: 'Đã thu hồi',HELD: 'Tạm giữ',DELIVERED: 'Đã giao',COMPLETED: 'Hoàn thành' };
export type AffiliateProductHistory = { id: string; createdAt: string; actorDisplayName: string; action: string; oldEnabled: boolean | null; newEnabled: boolean | null; oldShopCommissionRate: number | null; newShopCommissionRate: number | null; oldRevision: number | null; newRevision: number | null; reason: string | null; isBulk: boolean };
export type AffiliateHistoryFilters = { action: string; search: string; from: string; to: string; page: number };
export function affiliateHistoryPath(productId: string, filters: AffiliateHistoryFilters): string {
  const date = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Nhập ngày theo định dạng YYYY-MM-DD.');
    const parsed = new Date(`${value}T00:00:00+07:00`);
    if (!Number.isFinite(parsed.getTime()) || new Date(parsed.getTime()+7*3600000).toISOString().slice(0,10) !== value) throw new Error('Ngày lọc không hợp lệ.');
    return parsed;
  };
  const start = filters.from ? date(filters.from) : null, end = filters.to ? date(filters.to) : null;
  if (start && end && end < start) throw new Error('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
  const query = new URLSearchParams({ page: String(filters.page),pageSize: '10',...(filters.action ? { status: filters.action } : {}),...(filters.search.trim() ? { search: filters.search.trim() } : {}),...(start ? { from: start.toISOString() } : {}),...(end ? { to: new Date(end.getTime()+86400000).toISOString() } : {}) });
  return `/seller/affiliate/products/${encodeURIComponent(productId)}/history?${query}`;
}
export function affiliateHistoryState(enabled: boolean | null, rate: number | null): string {
  if (enabled === null && rate === null) return 'Chưa lưu trạng thái trước đó';
  return [enabled === null ? '' : enabled ? 'Đang bật' : 'Đã tắt',rate === null ? '' : `${(rate*100).toLocaleString('vi-VN')}%`].filter(Boolean).join(' · ');
}
export function readAffiliateHistoryPage(value: unknown): AffiliatePage<AffiliateProductHistory> {
  const page = readAffiliatePage<AffiliateProductHistory>(value);
  if (!page.items.every(row => row && typeof row.id === 'string' && typeof row.actorDisplayName === 'string' && typeof row.action === 'string' && Number.isFinite(Date.parse(row.createdAt))
      && [row.oldEnabled,row.newEnabled].every(flag => flag === null || typeof flag === 'boolean')
      && [row.oldShopCommissionRate,row.newShopCommissionRate].every(rate => rate === null || typeof rate === 'number' && Number.isFinite(rate) && rate >= 0)
      && [row.oldRevision,row.newRevision].every(revision => revision === null || Number.isInteger(revision) && revision >= 0)
      && (row.reason === null || typeof row.reason === 'string') && typeof row.isBulk === 'boolean')) throw new Error('Dữ liệu lịch sử Affiliate không hợp lệ.');
  return page;
}
