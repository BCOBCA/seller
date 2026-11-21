import { afterEach, expect, it, vi } from 'vitest';
import { printOrder } from '../src/features/print-order.web';
import { orderPrintData } from '../src/features/order-print-document';
import type { OrderDetail } from '../src/features/order-detail';

const order = { id: 'o', code: 'BCA01', customer: 'Test receiver', phone: '0900000000', address: 'Test address', status: 'ready_to_ship', shipping: 0, subtotal: 19000, total: 19000, createdAt: '2026-11-19T02:00:00Z', paymentMethod: 'COD', paymentStatus: 'UNPAID', note: '', items: [], shipments: [], history: [], vouchers: [] } as unknown as OrderDetail;
const shop = { name: 'Shop test', phone: '', address: '' };
afterEach(() => vi.unstubAllGlobals());
it('reports popup blocking without writing or changing the order', () => {
  vi.stubGlobal('window', { open: vi.fn(() => null) });
  expect(() => printOrder(order, shop)).toThrow('chặn cửa sổ in');
  expect(orderPrintData(order).codAmount).toBe(19000);
});
it('prints a private local preview and leaves it open after the print dialog', async () => {
  const handlers: Record<string, () => void> = {};
  const preview = { opener: {}, closed: false, close: vi.fn(), focus: vi.fn(), print: vi.fn(), document: {
    open: vi.fn(), write: vi.fn(), close: vi.fn(), fonts: { ready: Promise.resolve() },
    getElementById: (id: string) => ({ addEventListener: (_event: string, handler: () => void) => { handlers[id] = handler; } }),
  } };
  const open = vi.fn(() => preview); vi.stubGlobal('window', { open });
  printOrder(order, shop); await Promise.resolve();
  expect(open).toHaveBeenCalledWith('about:blank', '_blank', 'width=560,height=820');
  expect(preview.opener).toBeNull(); expect(preview.document.write).toHaveBeenCalledWith(expect.stringContaining('PHIẾU ĐƠN HÀNG'));
  expect(preview.print).toHaveBeenCalledOnce(); expect(preview.close).not.toHaveBeenCalled();
  handlers['print-order'](); expect(preview.print).toHaveBeenCalledTimes(2);
  handlers['close-print'](); expect(preview.close).toHaveBeenCalledOnce();
});
