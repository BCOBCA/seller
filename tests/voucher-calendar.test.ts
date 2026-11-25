import { describe, expect, it } from 'vitest';
import { applyVoucherDescriptionTemplate, parseVoucherDateTime, validateVoucher, vietnamDateTime, voucherCalendarDays, voucherDescriptionTemplate, voucherDraft } from '../src/features/vouchers';

describe('voucher calendar and guidance', () => {
  it('aligns the calendar to Monday and handles leap days and short months', () => {
    const leap = voucherCalendarDays(2024, 2);
    expect(leap.slice(0, 4)).toEqual([null, null, null, 1]);
    expect(leap.filter(day => day !== null)).toHaveLength(29);
    expect(voucherCalendarDays(2026, 2).filter(day => day !== null)).toHaveLength(28);
    expect(voucherCalendarDays(2026, 12).filter(day => day !== null)).toHaveLength(31);
  });
  it('converts selected Vietnam midnight across the UTC date boundary and rejects malformed dates/times', () => {
    expect(new Date(parseVoucherDateTime('2099-01-01 00:15')).toISOString()).toBe('2098-12-31T17:15:00.000Z');
    expect(vietnamDateTime('2098-12-31T17:15:00.000Z')).toBe('2099-01-01 00:15');
    for (const invalid of ['2026-02-29 09:00', '2026-12-01 24:00', '2026-12-01 09:60', '2026-12-01 9:00']) expect(parseVoucherDateTime(invalid)).toBeNaN();
  });
  it('keeps the existing rule that an end selected from the calendar must be after the start', () => {
    const draft = { ...voucherDraft(), code: 'SHOP20', discountValue: '20000', startsAt: '2099-01-02 09:00', expiresAt: '2099-01-02 08:00' };
    expect(validateVoucher(draft).errors).toHaveProperty('expiresAt');
  });
  it('describes fixed savings, minimum, per-user uses and product scope', () => {
    const draft = { ...voucherDraft(), discountValue: '20000', minOrderAmount: '200000', selectedProducts: true, perUserLimit: '2' };
    const text = voucherDescriptionTemplate(draft);
    expect(text).toContain('Giảm 20.000đ cho đơn hàng từ 200.000đ.');
    expect(text).toContain('Mỗi khách hàng sử dụng tối đa 2 lần.');
    expect(text).toContain('Áp dụng cho một số sản phẩm của shop.');
    expect(voucherDescriptionTemplate({ ...draft, minOrderAmount: '0', selectedProducts: false })).toContain('không yêu cầu giá trị đơn tối thiểu');
    expect(voucherDescriptionTemplate({ ...draft, minOrderAmount: 'abc' })).not.toContain('NaN');
  });
  it.each(['FIXED', 'PERCENT'] as const)('lists only the selected product names below the scope in the %s description', discountType => {
    const products = [{ id: 'p1', name: 'Trà sen' }, { id: 'p2', name: 'Cà phê rang' }, { id: 'p3', name: 'Sản phẩm không chọn' }];
    const draft = { ...voucherDraft(), discountType, discountValue: '10', maxDiscount: '50000', selectedProducts: true, productIds: ['p2', 'p1'] };
    const text = voucherDescriptionTemplate(draft, products);
    expect(text).toContain('Áp dụng cho một số sản phẩm của shop.\nDanh sách sản phẩm:\n- Cà phê rang\n- Trà sen');
    expect(text).not.toContain('Sản phẩm không chọn');
    expect(voucherDescriptionTemplate({ ...draft, productIds: ['p2'] }, products)).not.toContain('Trà sen');
    const wholeShop = voucherDescriptionTemplate({ ...draft, selectedProducts: false }, products);
    expect(wholeShop).toContain('toàn bộ sản phẩm của shop');
    expect(wholeShop).not.toContain('Danh sách sản phẩm');
  });
  it('describes percentages and their cap without mistaking the cap for the discount rate', () => {
    const text = voucherDescriptionTemplate({ ...voucherDraft(), discountType: 'PERCENT', discountValue: '10', maxDiscount: '50000', minOrderAmount: '200000' });
    expect(text).toContain('Giảm 10%, tối đa 50.000đ cho đơn hàng từ 200.000đ.');
    expect(text).toContain('Mỗi khách hàng sử dụng một lần.');
  });
  it('preserves compatible values and clears incompatible units when applying another template', () => {
    const fixed = { ...voucherDraft(), discountValue: '20000', minOrderAmount: '200000', description: 'Custom notes' };
    const same = applyVoucherDescriptionTemplate(fixed, 'FIXED');
    expect(same.discountValue).toBe('20000'); expect(same.description).toContain('Giảm 20.000đ');
    const percent = applyVoucherDescriptionTemplate(fixed, 'PERCENT');
    expect(percent.discountValue).toBe(''); expect(percent.maxDiscount).toBe('');
    expect(percent.minOrderAmount).toBe('200000'); expect(percent.description).toContain('[tỷ lệ giảm]');
    expect(validateVoucher(percent).errors).toHaveProperty('discountValue');
    const back = applyVoucherDescriptionTemplate({ ...percent, discountValue: '10', maxDiscount: '50000' }, 'FIXED');
    expect(back.maxDiscount).toBe(''); expect(back.description).not.toContain('tối đa');
    expect(fixed.description).toBe('Custom notes');
  });
});
