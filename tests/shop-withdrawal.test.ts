import { expect, it } from 'vitest';
import { shopWithdrawalQuote, shopWithdrawalResultUnknown, validateShopRecipient } from '../src/features/shop-withdrawal';
import { ApiError } from '../src/services/client';

const limits = { minimumWithdrawal: 100000, maximumWithdrawal: 2000000 };
it('caps withdraw-all by available funds and shop limit without deducting reserved funds twice', () => {
  expect(shopWithdrawalQuote('150000', 3500000, limits)).toMatchObject({ amount: 150000, withdrawable: 2000000, error: null });
  expect(shopWithdrawalQuote('150000', 150000, limits).withdrawable).toBe(150000);
});
it('preserves supported cents and rejects unsupported formats and out-of-range amounts', () => {
  expect(shopWithdrawalQuote('100000.25', 500000, limits).error).toBeNull();
  for (const value of ['-1', '1e6', '100.000', '100000.001', 'Infinity', '0', '99999', '2000001', '']) expect(shopWithdrawalQuote(value, 5000000, limits).error).toBeTruthy();
  expect(shopWithdrawalQuote('200000', 150000, limits).error).toBeTruthy();
});
it('does not allow submission while financial data is missing', () => {
  expect(shopWithdrawalQuote('100000', undefined, limits).withdrawable).toBeNull();
  expect(shopWithdrawalQuote('100000', 150000).error).toBeTruthy();
});
it('validates bank recipient fields without transforming account numbers', () => {
  expect(validateShopRecipient({bankName:'MBBank',accountNumber:'0012345678',accountHolder:'NGUYEN VAN A'})).toBeNull();
  for (const accountNumber of ['12345','12 345678', '1'.repeat(35)]) expect(validateShopRecipient({bankName:'MB',accountNumber,accountHolder:'A B'})).toBeTruthy();
  expect(validateShopRecipient({bankName:'',accountNumber:'0012345678',accountHolder:'A B'})).toBeTruthy();
});
it('retains the request on uncertain results but permits edits after a definite rejection', () => {
  for (const error of [new Error('network'), new ApiError('offline'), new ApiError('server', 500), new ApiError('timeout', 504)]) expect(shopWithdrawalResultUnknown(error)).toBe(true);
  for (const status of [400, 401, 403, 409, 429]) expect(shopWithdrawalResultUnknown(new ApiError('rejected', status))).toBe(false);
});
