import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import VoucherFormScreen from '../src/screens/VoucherFormScreen';
import { SellerVoucherCard } from '../src/components/vouchers/SellerVoucherCard';
import type { SellerVoucher } from '../src/features/vouchers';

const state = vi.hoisted(() => ({ params: {} as { edit?: string; copy?: string }, fields: [] as { labelAction?: React.ReactNode; label: string; hint?: string; placeholder?: string; autoGrow?: boolean; multiline?: boolean }[], actions: {} as Record<string, () => unknown>, post: vi.fn(), put: vi.fn(), replace: vi.fn(), detail: undefined as { voucher: SellerVoucher } | undefined }));
vi.mock('react-native', () => ({ View: 'div', Text: 'span', ActivityIndicator: () => null, Pressable: ({ children, accessibilityLabel, onPress }: { children: React.ReactNode; accessibilityLabel: string; onPress: () => void }) => { state.actions[accessibilityLabel] = onPress; return <button>{children}</button>; } }));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => state.params, useRouter: () => ({ replace: state.replace, back: vi.fn() }) }));
vi.mock('lucide-react-native', () => Object.fromEntries(['Check', 'Square', 'TicketPercent', 'CalendarDays', 'X', 'ChevronDown', 'FileText', 'Percent'].map(name => [name, () => null])));
vi.mock('../src/features/store', () => ({ useSeller: () => ({ shop: { id: 'shop-a' }, user: { id: 'seller' }, products: [] }) }));
vi.mock('../src/features/use-vouchers', () => ({ useVoucherResource: () => ({ data: state.detail }) }));
vi.mock('../src/services/api', () => ({ api: { post: state.post, put: state.put } }));
vi.mock('../src/theme', () => ({ colors: {}, ui: {}, money: (value: number) => `${value}đ` }));
vi.mock('../src/components/ui', () => ({ Page: ({ children }: { children: React.ReactNode }) => <main>{children}</main>, Field: (props: typeof state.fields[number]) => { state.fields.push(props); return <div><label>{props.label}</label>{props.labelAction}</div>; }, Chips: () => null, SearchField: () => null, ProductPicture: () => null, Button: ({ title, onPress }: { title: string; onPress: () => unknown }) => { state.actions[title] = onPress; return <button>{title}</button>; } }));
const voucher: SellerVoucher = { id: 'v1', storeId: 'shop-a', storeName: 'Shop A', code: 'SAVE10', name: 'Giảm giá', description: 'Điều kiện', discountType: 'PERCENT', discountValue: 10, maxDiscount: 30000, minOrderAmount: 200000, usageLimit: 100, perUserLimit: 1, usedCount: 3, claimedCount: 0, startsAt: '2099-01-01T00:00:00Z', expiresAt: '2099-02-01T00:00:00Z', status: 'UPCOMING', productIds: [], canEdit: true, createdAt: '2026-01-01', updatedAt: '2026-01-01', disabledReason: null };
beforeEach(() => { vi.clearAllMocks(); state.params = {}; state.fields = []; state.actions = {}; state.detail = undefined; state.post.mockResolvedValue(voucher); state.put.mockResolvedValue(voucher); });
it('offers a growing description with a template and explains money and usage inputs', () => {
  const html = renderToStaticMarkup(<VoucherFormScreen />);
  const description = state.fields.find(field => field.label === 'Mô tả ngắn');
  expect(description).toMatchObject({ multiline: true, autoGrow: true });
  expect(description?.placeholder).toContain('Giảm');
  expect(state.actions['Chọn mẫu mô tả']).toBeTypeOf('function');
  expect(html).not.toContain('Chọn mẫu có sẵn');
  expect(description?.labelAction).toBeTruthy();
  expect(state.actions['Chọn lịch cho Bắt đầu']).toBeTypeOf('function');
  expect(state.actions['Chọn lịch cho Kết thúc']).toBeTypeOf('function');
  expect(state.fields.find(field => field.label === 'Số tiền giảm (đ) *')?.hint).toContain('20000');
  expect(state.fields.find(field => field.label === 'Tổng lượt sử dụng *')?.hint).toContain('số nguyên');
});
it('renders real voucher terms and management actions in the ticket card', () => {
  const details = vi.fn(), edit = vi.fn(), duplicate = vi.fn(), disable = vi.fn();
  const html = renderToStaticMarkup(<SellerVoucherCard voucher={voucher} onDetails={details} onEdit={edit} onDuplicate={duplicate} onDisable={disable} />);
  for (const text of ['SAVE10', 'Giảm 10%', '200000đ', '30000đ', '3/100', 'Sắp diễn ra', 'Toàn bộ sản phẩm']) expect(html).toContain(text);
  expect(html).not.toContain('Xem chi tiết');
  state.actions['Chi tiết SAVE10'](); state.actions['Chỉnh sửa SAVE10'](); state.actions['Sao chép SAVE10'](); state.actions['Kết thúc sớm SAVE10']();
  for (const callback of [details, edit, duplicate, disable]) expect(callback).toHaveBeenCalledOnce();
});
it('uses the discount value as the seller voucher heading', () => {
  const html = renderToStaticMarkup(<SellerVoucherCard voucher={{ ...voucher, name: 'OLD_PROGRAM', discountType: 'FIXED', discountValue: 20000 }} />);
  expect(html).toContain('Giảm 20.000đ');
  expect(html).not.toContain('OLD_PROGRAM');
});
it('does not submit an incomplete new voucher', () => {
  renderToStaticMarkup(<VoucherFormScreen />); state.actions['Tạo và xuất bản'](); expect(state.post).not.toHaveBeenCalled();
});
it('hides the program name and maximum discount for a fixed voucher', () => {
  const html = renderToStaticMarkup(<VoucherFormScreen />);
  expect(html).not.toContain('Tên chương trình');
  expect(html).not.toContain('Giảm tối đa');
});
it('requires the maximum discount field for a percentage voucher', () => {
  state.params = { edit: 'v1' }; state.detail = { voucher };
  expect(renderToStaticMarkup(<VoucherFormScreen />)).toContain('Giảm tối đa (đ) *');
});
it('updates only the selected store endpoint and returns to its voucher list', async () => {
  state.params = { edit: 'v1' }; state.detail = { voucher };
  renderToStaticMarkup(<VoucherFormScreen />); await state.actions['Lưu thay đổi']();
  expect(state.put).toHaveBeenCalledWith('/seller/stores/shop-a/vouchers/v1', expect.objectContaining({ code: 'SAVE10', productIds: [], discountValue: 10 }));
  expect(state.replace).toHaveBeenCalledWith('/vouchers');
});
it('copies through the duplicate endpoint with a fresh code and dates', async () => {
  state.params = { copy: 'v1' }; state.detail = { voucher };
  renderToStaticMarkup(<VoucherFormScreen />); await state.actions['Tạo và xuất bản']();
  expect(state.post).toHaveBeenCalledWith('/seller/stores/shop-a/vouchers/v1/duplicate', expect.objectContaining({ code: expect.stringMatching(/^SHOP/) }));
  expect(state.post.mock.calls[0][1]).not.toHaveProperty('name');
  expect(state.post.mock.calls[0][1].code).not.toBe(voucher.code);
});
it('refuses editing a voucher whose published conditions are locked', () => {
  state.params = { edit: 'v1' }; state.detail = { voucher: { ...voucher, canEdit: false } };
  expect(renderToStaticMarkup(<VoucherFormScreen />)).toContain('Hãy sao chép'); expect(state.actions['Lưu thay đổi']).toBeUndefined();
});
