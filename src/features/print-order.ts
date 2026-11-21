import type { OrderDetail } from './order-detail';
import type { Shop } from './model';

export const canPrintOrder: boolean = false;
export function printOrder(_order: OrderDetail, _shop: Shop): void {
  throw new Error('Vui lòng mở kênh người bán trên trình duyệt để in phiếu đơn hàng.');
}
