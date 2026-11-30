import { expect, it } from 'vitest';
import { readWallet, readReturns, readReturnWindow, returnWindowVisible, type ReturnWindow } from '../src/features/wallet';

const window: ReturnWindow = { orderId: 'order',deliveredAt: '2026-11-01T10:00:00Z',returnDeadline: '2026-11-08T10:00:00Z',serverTime: '2026-11-08T09:59:59Z',canRequestReturn: true,hasReturnRequest: false,holdDays: 7 };
const wallet = { summary: { availableBalance: 75000,pendingBalance: 95000,debtBalance: 0,offsetAmount: 20000,serverTime: window.serverTime,holdDays: 7,reservedBalance: 0,disputedBalance: 0,paidTotal: 0,waitingFundsBalance: 0 },entries: { items: [],page: 1,pageSize: 10,totalItems: 0 } };
it('validates server-projected balances without doing client-side financial calculations', () => {
  expect(readWallet(wallet)).toBe(wallet);
  expect(() => readWallet({ ...wallet,summary: { ...wallet.summary,availableBalance: -1 } })).toThrow();
  expect(() => readWallet({ ...wallet,summary: { ...wallet.summary,pendingBalance: NaN } })).toThrow();
  expect(() => readWallet({ ...wallet,entries: { items: [],page: 0,pageSize: 10,totalItems: 0 } })).toThrow();
});
it('closes the new-request window at the deadline and retains existing requests afterward', () => {
  expect(returnWindowVisible(readReturnWindow(window))).toBe(true);
  expect(returnWindowVisible({ ...window,serverTime: window.returnDeadline! })).toBe(false);
  expect(returnWindowVisible({ ...window,serverTime: '2026-12-01T00:00:00Z',hasReturnRequest: true })).toBe(true);
  expect(returnWindowVisible({ ...window,deliveredAt: null,returnDeadline: null })).toBe(false);
});
it('rejects malformed return data rather than displaying fabricated status or dates', () => {
  expect(() => readReturnWindow({ ...window,holdDays: 0 })).toThrow();
  expect(() => readReturns({ items: [{ id: 'return',orderId: 'order',orderCode: 'BCA',amount: 100,reason: 'reason',status: 'UNKNOWN',createdAt: window.serverTime,deliveredAt: null,returnDeadline: null,completedAt: null }],page: 1,pageSize: 10,totalItems: 1 })).toThrow();
});
