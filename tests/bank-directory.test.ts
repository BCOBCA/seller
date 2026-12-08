import { expect, it } from 'vitest';
import { bankDirectory, findBank, searchBanks } from '../src/services/bank-directory';
it('searches bank short names, full Vietnamese names without accents and bank codes', () => {
  expect(searchBanks('ngoai thuong').some(b => b.shortName === 'Vietcombank')).toBe(true);
  expect(searchBanks('mb bank').some(b => b.code === 'MB')).toBe(true);
  expect(searchBanks('VCB').some(b => b.shortName === 'Vietcombank')).toBe(true);
  expect(searchBanks('bank-that-does-not-exist')).toEqual([]);
});
it('resolves saved aliases without inventing a logo for unknown legacy names', () => {
  expect(findBank('MB bank')?.code).toBe('MB');
  expect(findBank('VCB')?.shortName).toBe('Vietcombank');
  expect(findBank('My custom bank')).toBeUndefined();
  expect(new Set(bankDirectory.map(b => b.code)).size).toBe(bankDirectory.length);
  expect(bankDirectory.every(b => b.logo.startsWith('https://cdn.vietqr.io/img/'))).toBe(true);
});
