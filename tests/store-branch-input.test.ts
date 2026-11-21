import { describe, expect, it } from 'vitest';
import { normalizeBranchInput, validateBranchInput } from '../src/features/store-branch-input';

const input = { name: ' Kho chính ', phone: '+84 901 234 567', address: ' 12 Nguyễn Huệ ', provinceCode: '79', wardCode: '26734', setAsPickup: true, setAsReturn: true };
const provinces = [{ id: '79', name: 'Hồ Chí Minh' }];
const wards = [{ id: '26734', name: 'Phường Sài Gòn' }];

describe('seller warehouse address input', () => {
  it('normalizes contact details and preserves both warehouse roles in one request', () => {
    const normalized = normalizeBranchInput(input);
    expect(normalized).toEqual({ ...input, name: 'Kho chính', phone: '0901234567', address: '12 Nguyễn Huệ' });
    expect(validateBranchInput(normalized, provinces, wards)).toEqual({});
  });
  it('requires all address fields and a ward belonging to the selected province', () => {
    const errors = validateBranchInput({ ...input, name: ' ', phone: '', address: ' ', provinceCode: '', wardCode: '' }, provinces, wards);
    for (const field of ['name', 'phone', 'address', 'provinceCode', 'wardCode']) expect(errors[field]).toBeTruthy();
    expect(validateBranchInput(input, provinces, [{ id: '00001', name: 'Different province ward' }]).wardCode).toBeTruthy();
  });
  it.each(['123456789', '+491234567890', '090123456789', 'abcdef'])('rejects phone outside the Vietnamese shipping format: %s', phone => {
    expect(validateBranchInput(normalizeBranchInput({ ...input, phone }), provinces, wards).phone).toBeTruthy();
  });
  it.each(['0901234567', '+84901234567', '84 901 234 567', '(028) 3822-1234'])('accepts normalized Vietnamese mobile or landline: %s', phone => {
    expect(validateBranchInput(normalizeBranchInput({ ...input, phone }), provinces, wards).phone).toBeUndefined();
  });
  it('bounds names and street details without inventing carrier routing IDs', () => {
    const errors = validateBranchInput({ ...input, name: 'x'.repeat(201), address: 'x'.repeat(1001) }, provinces, wards);
    expect(errors.name).toBeTruthy(); expect(errors.address).toBeTruthy();
    expect(normalizeBranchInput(input)).not.toHaveProperty('ghnTestShopId');
  });
});
