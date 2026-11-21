import { expect, it, vi } from 'vitest';
import { updateOrderStatus } from '../src/features/order-status-update';

it.each([['ready_to_ship', 'CONFIRMED']] as const)('sends %s through the owner-scoped endpoint', async (status, expected) => {
  const put = vi.fn().mockResolvedValue({ id: 'o1' });
  await expect(updateOrderStatus({ put }, 'shop/a', 'order/b', status)).resolves.toEqual({ id: 'o1' });
  expect(put).toHaveBeenCalledWith('/seller/stores/shop%2Fa/orders/order%2Fb/status', { status: expected });
});

it('rejects unsupported transitions without sending a request', async () => {
  const put = vi.fn();
  await expect(updateOrderStatus({ put }, 's1', 'o1', 'completed')).rejects.toThrow();
  expect(put).not.toHaveBeenCalled();
});

it('preserves API failure for the screen to report', async () => {
  const failure = new Error('Trạng thái đơn đã thay đổi');
  await expect(updateOrderStatus({ put: vi.fn().mockRejectedValue(failure) }, 's1', 'o1', 'ready_to_ship')).rejects.toBe(failure);
});
it('never lets the shop manually mark carrier pickup', async () => {
  const put = vi.fn();
  await expect(updateOrderStatus({ put }, 's1', 'o1', 'shipping')).rejects.toThrow();
  expect(put).not.toHaveBeenCalled();
});

it('sends a trimmed cancellation reason to the selected store/order', async () => {
  const put = vi.fn();
  await updateOrderStatus({ put }, 'shop/a', 'order/b', 'cancelled', ' Hết hàng ');
  expect(put).toHaveBeenCalledWith('/seller/stores/shop%2Fa/orders/order%2Fb/status', { status: 'CANCELLED', reason: 'Hết hàng' });
});

it.each(['', '   ', 'a'.repeat(501)])('rejects an invalid cancellation reason before requesting the API', async reason => {
  const put = vi.fn();
  await expect(updateOrderStatus({ put }, 's1', 'o1', 'cancelled', reason)).rejects.toThrow();
  expect(put).not.toHaveBeenCalled();
});
