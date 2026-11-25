import { describe, expect, it } from 'vitest';
import { validateVoucher, voucherDraft } from '../src/features/vouchers';

describe('seller voucher input', () => {
  const valid = () => ({ ...voucherDraft(), code: 'SHOP20K', discountValue: '20000' });
  it('submits fixed discounts without a program name or a stale percentage cap', () => {
    const result = validateVoucher({ ...valid(), maxDiscount: 'invalid old cap' });
    expect(result.errors).toEqual({});
    expect(result.input).not.toHaveProperty('name');
    expect(result.input.maxDiscount).toBeNull();
  });
  it('converts Vietnam date/time to UTC and keeps whole-shop scope empty', () => {
    const d = { ...valid(), startsAt: '2099-01-01 07:00', expiresAt: '2099-01-02 07:00' };
    const result = validateVoucher(d);
    expect(result.errors).toEqual({}); expect(result.input.startsAt).toBe('2099-01-01T00:00:00.000Z'); expect(result.input.productIds).toEqual([]);
  });
  it('rejects uncapped percentages and invalid limits or empty selected-product scope', () => {
    expect(validateVoucher({ ...valid(), discountType: 'PERCENT', discountValue: '101' }).errors).toHaveProperty('discountValue');
    expect(validateVoucher({ ...valid(), discountType: 'PERCENT', discountValue: '10' }).errors).toHaveProperty('maxDiscount');
    expect(validateVoucher({ ...valid(), usageLimit: '1', perUserLimit: '2' }).errors).toHaveProperty('perUserLimit');
    expect(validateVoucher({ ...valid(), selectedProducts: true }).errors).toHaveProperty('productIds');
  });
  it('rejects expired/malformed dates and malformed numeric input', () => {
    expect(validateVoucher({ ...valid(), expiresAt: '2000-01-01 00:00' }).errors).toHaveProperty('expiresAt');
    expect(validateVoucher({ ...valid(), startsAt: 'tomorrow' }).errors).toHaveProperty('startsAt');
    expect(validateVoucher({ ...valid(), startsAt: '2099-02-31 07:00' }).errors).toHaveProperty('startsAt');
    expect(validateVoucher({ ...valid(), discountValue: 'abc', usageLimit: '1.5' }).errors).toMatchObject({ discountValue: expect.any(String), usageLimit: expect.any(String) });
  });
});
