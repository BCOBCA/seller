export type VoucherStatus = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'EXHAUSTED' | 'DISABLED';
export type SellerVoucher = {
  id: string; storeId: string | null; storeName: string; code: string; name: string; description: string;
  discountType: 'FIXED' | 'PERCENT' | 'SHIPPING'; discountValue: number; maxDiscount: number | null;
  minOrderAmount: number; usageLimit: number | null; perUserLimit: number; usedCount: number; claimedCount: number;
  startsAt: string; expiresAt: string; status: VoucherStatus; productIds: string[]; canEdit: boolean;
  createdAt: string; updatedAt: string; disabledReason: string | null;
};
export type VoucherPage = { vouchers: { items: SellerVoucher[]; page: number; totalPages: number; totalItems: number }; statistics: { active: number; upcoming: number; used: number } };
export type VoucherDetail = { voucher: SellerVoucher; usages: { items: { id: string; orderId: string; discountAmount: number; status: string; createdAt: string }[]; page: number; totalPages: number }; actions: { action: string; reason: string | null; createdAt: string }[] };
export type VoucherDraft = { code: string; description: string; discountType: 'FIXED' | 'PERCENT'; discountValue: string; maxDiscount: string; minOrderAmount: string; usageLimit: string; perUserLimit: string; startsAt: string; expiresAt: string; productIds: string[]; selectedProducts: boolean };
export const voucherStatusLabels: Record<VoucherStatus, string> = { ACTIVE: 'Đang diễn ra', UPCOMING: 'Sắp diễn ra', EXPIRED: 'Đã hết hạn', EXHAUSTED: 'Hết lượt', DISABLED: 'Đã vô hiệu hóa' };
export const voucherActionLabel = (action: string) => ({ CREATE_SELLER_VOUCHER: 'Shop tạo voucher', UPDATE_SELLER_VOUCHER: 'Shop cập nhật voucher', SELLER_DISABLE_VOUCHER: 'Shop kết thúc voucher', ADMIN_DISABLE_VOUCHER: 'Quản trị vô hiệu hóa voucher', CREATE: 'Tạo voucher', UPDATE: 'Cập nhật voucher' }[action] ?? 'Cập nhật voucher');
export const voucherTabs = [{ key: 'ALL', label: 'Tất cả' }, { key: 'ACTIVE', label: 'Đang diễn ra' }, { key: 'UPCOMING', label: 'Sắp diễn ra' }, { key: 'ENDED', label: 'Đã kết thúc' }];
const record = (value: unknown): Record<string, unknown> => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Dữ liệu voucher không hợp lệ.'); return value as Record<string, unknown>; };
export function readVoucher(value: unknown): SellerVoucher {
  const x = record(value);
  if (['id', 'storeName', 'code', 'name', 'description', 'startsAt', 'expiresAt', 'createdAt', 'updatedAt'].some(key => typeof x[key] !== 'string')
    || !Object.hasOwn(voucherStatusLabels, String(x.status)) || !['FIXED', 'PERCENT', 'SHIPPING'].includes(String(x.discountType))
    || ['discountValue', 'minOrderAmount', 'perUserLimit', 'usedCount', 'claimedCount'].some(key => typeof x[key] !== 'number' || !Number.isFinite(x[key]))
    || !Array.isArray(x.productIds) || x.productIds.some(id => typeof id !== 'string') || typeof x.canEdit !== 'boolean') throw new Error('Dữ liệu voucher không hợp lệ.');
  return x as unknown as SellerVoucher;
}
export function readVoucherPage(value: unknown): VoucherPage {
  const x = record(value), page = record(x.vouchers), stats = record(x.statistics);
  if (!Array.isArray(page.items) || ['page', 'totalPages', 'totalItems'].some(key => typeof page[key] !== 'number') || ['active', 'upcoming', 'used'].some(key => typeof stats[key] !== 'number')) throw new Error('Danh sách voucher không hợp lệ.');
  return { vouchers: { ...page, items: page.items.map(readVoucher) }, statistics: stats } as VoucherPage;
}
export function readVoucherDetail(value: unknown): VoucherDetail {
  const x = record(value), usages = record(x.usages);
  if (!Array.isArray(usages.items) || !Array.isArray(x.actions)) throw new Error('Chi tiết voucher không hợp lệ.');
  return { ...x, voucher: readVoucher(x.voucher) } as VoucherDetail;
}
export const vietnamDateTime = (value: string) => new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
export function parseVoucherDateTime(value: string) {
  const time = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value) ? Date.parse(`${value.replace(' ', 'T')}:00+07:00`) : NaN;
  return Number.isFinite(time) && vietnamDateTime(new Date(time).toISOString()) === value ? time : NaN;
}
export function voucherCalendarDays(year: number, month: number): (number | null)[] {
  const first = new Date(`${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01T00:00:00Z`);
  const last = new Date(first); last.setUTCMonth(first.getUTCMonth() + 1, 0);
  const offset = (first.getUTCDay() + 6) % 7;
  const cells = Math.ceil((offset + last.getUTCDate()) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => index >= offset && index < offset + last.getUTCDate() ? index - offset + 1 : null);
}
export type VoucherDescriptionProduct = { id: string; name: string };
export function voucherDescriptionTemplate(draft: Pick<VoucherDraft, 'discountType' | 'discountValue' | 'maxDiscount' | 'minOrderAmount' | 'perUserLimit' | 'selectedProducts' | 'productIds'>, products: readonly VoucherDescriptionProduct[] = []) {
  const number = (value: string, minimum: number) => value.trim() && Number.isFinite(Number(value)) && Number(value) >= minimum ? Number(value) : null;
  const format = (value: number | null, placeholder: string) => value === null ? `[${placeholder}]` : value.toLocaleString('vi-VN');
  const discount = number(draft.discountValue, 0.01), minimum = number(draft.minOrderAmount, 0), limit = number(draft.perUserLimit, 1);
  const benefit = draft.discountType === 'PERCENT'
    ? `Giảm ${format(discount !== null && discount <= 100 ? discount : null, 'tỷ lệ giảm')}%, tối đa ${format(number(draft.maxDiscount, 0.01), 'mức giảm tối đa')}đ`
    : `Giảm ${format(discount, 'số tiền giảm')}đ`;
  const condition = minimum === 0 ? ', không yêu cầu giá trị đơn tối thiểu' : ` cho đơn hàng từ ${format(minimum, 'đơn tối thiểu')}đ`;
  const uses = limit === 1 ? 'Mỗi khách hàng sử dụng một lần.' : `Mỗi khách hàng sử dụng tối đa ${format(limit !== null && Number.isInteger(limit) ? limit : null, 'số lượt')} lần.`;
  const names = new Map(products.map(product => [product.id, product.name.trim().replace(/\s+/g, ' ')]));
  const list = draft.productIds.map(id => `- ${names.get(id) || '[Tên sản phẩm chưa tải được]'}`).join('\n');
  const scope = draft.selectedProducts
    ? `Áp dụng cho một số sản phẩm của shop.\nDanh sách sản phẩm:\n${list || '- [Chọn sản phẩm ở mục Phạm vi áp dụng]'}\nKhông áp dụng cho phí giao hàng.`
    : 'Áp dụng cho toàn bộ sản phẩm của shop. Không áp dụng cho phí giao hàng.';
  return `${benefit}${condition}. ${uses}\n${scope}`;
}
export function applyVoucherDescriptionTemplate(draft: VoucherDraft, type: VoucherDraft['discountType'], products: readonly VoucherDescriptionProduct[] = []): VoucherDraft {
  const next = { ...draft, discountType: type, discountValue: type === draft.discountType ? draft.discountValue : '', maxDiscount: type === 'PERCENT' && type === draft.discountType ? draft.maxDiscount : '' };
  return { ...next, description: voucherDescriptionTemplate(next, products) };
}
export function voucherDraft(voucher?: SellerVoucher, duplicate = false): VoucherDraft {
  const now = Date.now() + 5 * 60000;
  return { code: !voucher || duplicate ? `SHOP${now.toString(36).toUpperCase()}` : voucher.code, description: voucher?.description ?? '',
    discountType: voucher?.discountType === 'PERCENT' ? 'PERCENT' : 'FIXED', discountValue: voucher ? String(voucher.discountValue) : '', maxDiscount: voucher?.maxDiscount == null ? '' : String(voucher.maxDiscount),
    minOrderAmount: String(voucher?.minOrderAmount ?? 0), usageLimit: String(voucher?.usageLimit ?? 100), perUserLimit: String(voucher?.perUserLimit ?? 1),
    startsAt: vietnamDateTime(!voucher || duplicate ? new Date(now).toISOString() : voucher.startsAt), expiresAt: vietnamDateTime(!voucher || duplicate ? new Date(now + 7 * 86400000).toISOString() : voucher.expiresAt),
    productIds: voucher?.productIds ?? [], selectedProducts: !!voucher?.productIds.length };
}
export function validateVoucher(d: VoucherDraft, now = Date.now()) {
  const errors: Partial<Record<keyof VoucherDraft, string>> = {};
  if (!/^[a-zA-Z0-9_-]{3,50}$/.test(d.code.trim())) errors.code = 'Nhập 3–50 chữ, số, dấu - hoặc _.';
  if (d.description.length > 10000) errors.description = 'Mô tả tối đa 10.000 ký tự.';
  const number = (key: 'discountValue' | 'minOrderAmount' | 'usageLimit' | 'perUserLimit' | 'maxDiscount', min: number, integer = false) => {
    const value = Number(d[key]); if (!d[key].trim() || !Number.isFinite(value) || value < min || integer && !Number.isInteger(value) || Math.round(value * 100) / 100 !== value) errors[key] = integer ? 'Nhập số nguyên hợp lệ.' : 'Nhập số tiền hợp lệ.';
  };
  number('discountValue', 0.01); number('minOrderAmount', 0); number('usageLimit', 1, true); number('perUserLimit', 1, true);
  if (d.discountType === 'PERCENT') number('maxDiscount', 0.01);
  if (d.discountType === 'PERCENT' && Number(d.discountValue) > 100) errors.discountValue = 'Tỷ lệ không vượt quá 100%.';
  if (Number(d.perUserLimit) > Number(d.usageLimit)) errors.perUserLimit = 'Không vượt quá tổng lượt sử dụng.';
  const start = parseVoucherDateTime(d.startsAt), end = parseVoucherDateTime(d.expiresAt);
  if (!Number.isFinite(start)) errors.startsAt = 'Nhập ngày giờ theo DD/MM/YYYY HH:mm.';
  if (!Number.isFinite(end) || end <= start || end <= now) errors.expiresAt = 'Kết thúc phải sau bắt đầu và sau hiện tại.';
  if (d.selectedProducts && (!d.productIds.length || d.productIds.length > 100)) errors.productIds = 'Chọn từ 1 đến 100 sản phẩm.';
  return { errors, input: { code: d.code.trim().toUpperCase(), description: d.description.trim(), discountType: d.discountType,
    discountValue: Number(d.discountValue), maxDiscount: d.discountType === 'PERCENT' && d.maxDiscount ? Number(d.maxDiscount) : null, minOrderAmount: Number(d.minOrderAmount), usageLimit: Number(d.usageLimit), perUserLimit: Number(d.perUserLimit),
    startsAt: Number.isFinite(start) ? new Date(start).toISOString() : '', expiresAt: Number.isFinite(end) ? new Date(end).toISOString() : '', productIds: d.selectedProducts ? d.productIds : [] } };
}
