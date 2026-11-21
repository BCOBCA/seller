import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { maintainSellerSession } from '../src/services/session-maintenance';
const device = vi.hoisted(() => ({ os: 'web', state: 'background', listener: null as null | ((value: string) => void), remove: vi.fn() }));
vi.mock('react-native', () => ({
  Platform: { get OS() { return device.os; } },
  AppState: { get currentState() { return device.state; }, addEventListener: (_event: string, listener: (value: string) => void) => { device.listener = listener; return { remove: device.remove }; } },
}));

let page: EventTarget & { visibilityState: string };
let windowEvents: EventTarget;
let connection: { onLine: boolean };
beforeEach(() => {
  vi.useFakeTimers(); device.os = 'web'; device.state = 'background'; device.listener = null; device.remove.mockClear();
  page = Object.assign(new EventTarget(), { visibilityState: 'visible' }); windowEvents = new EventTarget(); connection = { onLine: true };
  vi.stubGlobal('document', page); vi.stubGlobal('window', windowEvents); vi.stubGlobal('navigator', connection);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('seller session maintenance', () => {
  it('checks on active intervals and resumes, pausing hidden/offline pages and cleaning up', async () => {
    const check = vi.fn(async () => {}); const stop = maintainSellerSession(check);
    await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(1);
    page.visibilityState = 'hidden';
    windowEvents.dispatchEvent(new Event('focus')); await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(1);
    page.visibilityState = 'visible'; page.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(0); expect(check).toHaveBeenCalledTimes(2);
    connection.onLine = false; await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(2);
    connection.onLine = true; windowEvents.dispatchEvent(new Event('online')); await vi.advanceTimersByTimeAsync(0); expect(check).toHaveBeenCalledTimes(3);
    stop(); windowEvents.dispatchEvent(new Event('focus')); await vi.advanceTimersByTimeAsync(60000); expect(check).toHaveBeenCalledTimes(3);
  });

  it('does not run overlapping lifecycle checks and recovers after a temporary error', async () => {
    let finish!: () => void;
    const check = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const stop = maintainSellerSession(check);
    windowEvents.dispatchEvent(new Event('focus')); windowEvents.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(1);
    finish(); await vi.advanceTimersByTimeAsync(0);
    check.mockImplementationOnce(() => Promise.reject(new Error('offline')));
    await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(3);
    finish(); stop();
  });

  it('checks when the native app returns to active and removes its subscription', async () => {
    device.os = 'android';
    const check = vi.fn(async () => {}); const stop = maintainSellerSession(check);
    await vi.advanceTimersByTimeAsync(30000); expect(check).not.toHaveBeenCalled();
    device.listener?.('active'); await vi.advanceTimersByTimeAsync(0); expect(check).toHaveBeenCalledTimes(1);
    device.listener?.('background'); await vi.advanceTimersByTimeAsync(30000); expect(check).toHaveBeenCalledTimes(1);
    stop(); expect(device.remove).toHaveBeenCalledOnce();
  });
});
