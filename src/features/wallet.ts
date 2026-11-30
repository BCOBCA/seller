export type WalletStatus = 'FINANCE_REVIEW' | 'PENDING' | 'WAITING_FUNDS' | 'AVAILABLE' | 'RETURN_HOLD' | 'PAID' | 'CANCELLED';
export const walletStatusLabels: Record<WalletStatus,string> = { FINANCE_REVIEW: 'Chờ admin rà soát trợ giá đơn cũ', PENDING: 'Chờ hết bảo vệ / quyết toán', WAITING_FUNDS: 'Chờ cộng số dư', AVAILABLE: 'Đã vào số dư khả dụng', RETURN_HOLD: 'Đang xử lý trả hàng / khiếu nại', PAID: 'Đã thanh toán', CANCELLED: 'Đã hủy / hoàn tiền' };
export const returnStatusLabels: Record<string,string> = { FINANCE_REVIEW: 'Chờ admin rà soát trợ giá đơn cũ', PENDING: 'Chờ xử lý', APPROVED: 'Đã duyệt', REJECTED: 'Đã từ chối', COMPLETED: 'Đã hoàn tiền' };
export type WalletEntry = { id: string; orderId: string; orderCode: string; grossAmount: number; feeAmount: number; netAmount: number; status: WalletStatus; deliveredAt: string | null; availableAt: string | null; hasActiveReturn: boolean; createdAt: string };
export type FinancePage<T> = { items: T[]; page: number; pageSize: number; totalItems: number };
export type ShopWallet = { summary: { availableBalance: number; pendingBalance: number; debtBalance: number; offsetAmount: number; serverTime: string; holdDays: number; reservedBalance: number; disputedBalance: number; paidTotal: number; waitingFundsBalance: number }; entries: FinancePage<WalletEntry> };
export type ShopReturn = { id: string; orderId: string; orderCode: string; amount: number; reason: string; status: string; createdAt: string; deliveredAt: string | null; returnDeadline: string | null; completedAt: string | null };
export type ReturnWindow = { orderId: string; deliveredAt: string | null; returnDeadline: string | null; canRequestReturn: boolean; hasReturnRequest: boolean; serverTime: string; holdDays: number };
const text = (v: unknown): v is string => typeof v === 'string';
const date = (v: unknown) => text(v) && Number.isFinite(Date.parse(v));
const nullableDate = (v: unknown) => v === null || date(v);
const amount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const count = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0;
const invalid = () => new Error('Dữ liệu ví / trả hàng không hợp lệ. Vui lòng tải lại.');
function page<T>(value: FinancePage<T>) {
  if (!value || !Array.isArray(value.items) || !count(value.page) || value.page < 1 || !count(value.pageSize) || value.pageSize < 1 || value.pageSize > 50 || !count(value.totalItems) || value.items.length > value.pageSize || value.items.length > value.totalItems) throw invalid();
}
export function readWallet(value: unknown): ShopWallet {
  const v = value as ShopWallet | null;
  if (!v?.summary || ![v.summary.availableBalance,v.summary.pendingBalance,v.summary.debtBalance,v.summary.offsetAmount,v.summary.reservedBalance,v.summary.disputedBalance,v.summary.paidTotal,v.summary.waitingFundsBalance].every(amount) || !date(v.summary.serverTime) || v.summary.holdDays !== 7) throw invalid();
  page(v.entries);
  if (!v.entries.items.every(r => r && [r.id,r.orderId,r.orderCode].every(text) && !!r.id && !!r.orderId && [r.grossAmount,r.feeAmount,r.netAmount].every(amount) && Object.hasOwn(walletStatusLabels,r.status) && [r.deliveredAt,r.availableAt].every(nullableDate) && typeof r.hasActiveReturn === 'boolean' && date(r.createdAt))) throw invalid();
  return v;
}
export function readReturns(value: unknown): FinancePage<ShopReturn> {
  const v = value as FinancePage<ShopReturn>; page(v);
  if (!v.items.every(r => r && [r.id,r.orderId,r.orderCode,r.reason].every(text) && !!r.id && amount(r.amount) && Object.hasOwn(returnStatusLabels,r.status) && date(r.createdAt) && [r.deliveredAt,r.returnDeadline,r.completedAt].every(nullableDate))) throw invalid();
  return v;
}
export function readReturnWindow(value: unknown): ReturnWindow {
  const v = value as ReturnWindow | null;
  if (!v || !text(v.orderId) || !v.orderId || ![v.deliveredAt,v.returnDeadline].every(nullableDate) || !date(v.serverTime) || typeof v.canRequestReturn !== 'boolean' || typeof v.hasReturnRequest !== 'boolean' || v.holdDays !== 7) throw invalid();
  return v;
}
export function returnWindowVisible(window: ReturnWindow) {
  return window.hasReturnRequest || window.canRequestReturn && !!window.returnDeadline && !!window.deliveredAt && Date.parse(window.serverTime) >= Date.parse(window.deliveredAt) && Date.parse(window.serverTime) < Date.parse(window.returnDeadline);
}
