import type { FinanceSettings } from './after-sales';
import { ApiError } from '../services/client';

export type ShopRecipient = { bankName: string; accountNumber: string; accountHolder: string };
export function validateShopRecipient(bank: ShopRecipient) {
  if (bank.bankName.trim().length < 2 || bank.bankName.trim().length > 150) return 'Chọn ngân hàng thụ hưởng hợp lệ.';
  if (!/^\d{6,34}$/.test(bank.accountNumber.trim())) return 'Số tài khoản phải gồm 6–34 chữ số.';
  if (bank.accountHolder.trim().length < 2 || bank.accountHolder.trim().length > 150) return 'Nhập tên chủ tài khoản từ 2–150 ký tự.';
  return null;
}
export function shopWithdrawalQuote(text: string, available?: number, settings?: Pick<FinanceSettings, 'minimumWithdrawal' | 'maximumWithdrawal'>) {
  const parsed = /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : NaN;
  const amount = Number.isFinite(parsed) && Number.isSafeInteger(Math.round(parsed * 100)) && parsed > 0 ? parsed : 0;
  const withdrawable = available !== undefined && settings ? Math.max(0, Math.min(available, settings.maximumWithdrawal)) : null;
  let error: string | null = null;
  if (withdrawable === null || !settings) error = 'Chờ tải số dư và hạn mức rút tiền.';
  else if (!amount) error = 'Nhập số tiền hợp lệ, không dùng dấu phân cách hàng nghìn.';
  else if (amount < settings.minimumWithdrawal) error = 'Số tiền thấp hơn hạn mức rút tối thiểu.';
  else if (amount > settings.maximumWithdrawal) error = 'Số tiền vượt hạn mức mỗi lần rút.';
  else if (amount > withdrawable) error = 'Số dư khả dụng không đủ.';
  return { amount, withdrawable, error };
}
export function shopWithdrawalResultUnknown(error: unknown) {
  return !(error instanceof ApiError) || !error.status || error.status >= 500;
}
