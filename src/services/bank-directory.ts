import catalogue from '../data/banks.json';

// Public directory snapshot: https://api.vietqr.io/v2/banks (2026-12-07).
// Names/logos only. Account details are never sent to this provider.
export type BankDirectoryEntry = { code: string; name: string; shortName: string; logo: string };
export const bankDirectory: readonly BankDirectoryEntry[] = catalogue;
function normalize(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]/g, ''); }
export function searchBanks(search: string) {
  const query = normalize(search);
  return bankDirectory.filter(bank => [bank.code, bank.shortName, bank.name].some(value => normalize(value).includes(query)));
}
export function findBank(name: string) {
  const query = normalize(name);
  return query ? bankDirectory.find(bank => [bank.code, bank.shortName, bank.name].some(value => normalize(value) === query)) : undefined;
}
