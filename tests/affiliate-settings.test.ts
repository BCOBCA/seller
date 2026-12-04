import { describe, expect, it } from 'vitest';
import { affiliateHistoryPath, affiliateHistoryState, affiliateRate, enrollmentRequest } from '../src/features/affiliate';

describe('Affiliate enrollment', () => {
  it('accepts percentages up to 15 and converts once to a decimal rate', () => {
    expect(affiliateRate('15')).toBe(.15);
    expect(affiliateRate('2,5')).toBe(.025);
    for (const invalid of ['0','15.01','-1','abc','']) expect(() => affiliateRate(invalid)).toThrow();
  });
  it('requires selected products and keeps enabling distinct from disabling', () => {
    expect(() => enrollmentRequest([], true, '10')).toThrow();
    expect(enrollmentRequest(['a','a','b'], true, '10')).toEqual({ productIds: ['a','b'], enabled: true, shopCommissionRate: .1 });
    expect(enrollmentRequest(['a'], false, '')).toEqual({ productIds: ['a'], enabled: false, shopCommissionRate: 0 });
  });
});
describe('Affiliate product change history', () => {
  it('encodes the product and uses inclusive Vietnam dates with an exclusive API end', () => {
    const path = affiliateHistoryPath('a/b',{ action: 'SELLER_AFFILIATE_CONFIGURATION',search: 'Nguyễn An',from: '2027-01-01',to: '2027-01-31',page: 2 });
    const [route,query] = path.split('?'); const params = new URLSearchParams(query);
    expect(route).toBe('/seller/affiliate/products/a%2Fb/history'); expect(params.get('page')).toBe('2');
    expect(params.get('from')).toBe('2026-12-31T17:00:00.000Z'); expect(params.get('to')).toBe('2027-01-31T17:00:00.000Z');
    expect(params.get('search')).toBe('Nguyễn An'); expect(params.get('status')).toBe('SELLER_AFFILIATE_CONFIGURATION');
  });
  it('rejects invalid date ranges and shows unknown legacy state explicitly', () => {
    expect(() => affiliateHistoryPath('id',{ action: '',search: '',from: '2027-02-30',to: '',page: 1 })).toThrow();
    expect(() => affiliateHistoryPath('id',{ action: '',search: '',from: '2027-02-01',to: '2027-01-01',page: 1 })).toThrow();
    expect(affiliateHistoryState(null,null)).toBe('Chưa lưu trạng thái trước đó');
    expect(affiliateHistoryState(true,.08)).toContain('8%'); expect(affiliateHistoryState(false,.1)).toContain('Đã tắt');
  });
});
