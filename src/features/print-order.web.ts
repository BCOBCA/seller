import type { OrderDetail } from './order-detail';
import type { Shop } from './model';
import { buildOrderPrintDocument } from './order-print-document';

export const canPrintOrder = true;

export function printOrder(order: OrderDetail, shop: Shop): void {
  const html = buildOrderPrintDocument(order, shop);
  const preview = window.open('about:blank', '_blank', 'width=560,height=820');
  if (!preview) throw new Error('Trình duyệt đang chặn cửa sổ in. Cho phép cửa sổ bật lên cho trang này rồi thử lại.');
  try {
    preview.opener = null;
    preview.document.open();
    // All order/shop text is escaped by the document builder; SVG is generated locally.
    preview.document.write(html);
    preview.document.close();
    preview.document.getElementById('print-order')?.addEventListener('click', () => preview.print());
    preview.document.getElementById('close-print')?.addEventListener('click', () => preview.close());
    void preview.document.fonts.ready.then(() => { if (!preview.closed) { preview.focus(); preview.print(); } });
  } catch {
    preview.close();
    throw new Error('Chưa mở được phiếu in. Vui lòng thử lại trên trình duyệt.');
  }
}
