import { code128, drawingSVG } from '@bwip-js/generic';
import type { OrderDetail } from './order-detail';
import { methodLabels, paymentLabels } from './order-detail';
import { merchandiseTotal, type Shop } from './model';

const escape = (value: string | number) => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const money = (value: number) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value)} đ`;
const date = (value: string) => new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
const maskedPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Chưa có thông tin';
  if (digits.length <= 5) return '*'.repeat(digits.length);
  return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 5)}${digits.slice(-2)}`;
};

export function orderPrintData(order: OrderDetail) {
  const voided = order.status === 'cancelled' || order.status === 'refunded';
  const shipment = order.shipments.find(s => s.trackingCode.trim() && !['cancel', 'cancelled', 'returned'].includes(s.status.toLowerCase()));
  const barcodeValue = shipment?.trackingCode || order.code || order.id;
  const settled = voided || order.status === 'completed' || ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED', 'CANCELLED'].includes(order.paymentStatus);
  const codAmount = settled ? 0 : !order.paymentMethod ? null : order.paymentMethod !== 'COD' ? 0 : ['UNPAID', 'PENDING'].includes(order.paymentStatus) ? order.total ?? null : null;
  return { voided, shipment, barcodeValue, barcodeLabel: shipment ? 'Mã vận đơn' : 'Mã đơn hàng', codAmount };
}

export function buildOrderPrintDocument(order: OrderDetail, shop: Shop) {
  if (order.total == null || !Number.isFinite(order.total) || order.total < 0) throw new Error('Chưa có tổng tiền chính xác để in phiếu. Vui lòng tải lại đơn hàng.');
  const data = orderPrintData(order);
  const barcode = /^[\x20-\x7e]{1,80}$/.test(data.barcodeValue) ? code128({ bcid: 'code128', text: data.barcodeValue, scale: 2, height: 11, includetext: false, paddingwidth: 12, paddingheight: 2 }, drawingSVG()) : '';
  const amountRow = (label: string, value: number, discount = false) => `<div class="amount"><span>${label}</span><strong>${discount ? '−' : ''}${escape(money(value))}</strong></div>`;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Phiếu đơn hàng ${escape(order.code || order.id)}</title>
<style>
@page { size: 105mm 148mm; margin: 4mm; }
* { box-sizing: border-box; } body { margin: 0; color: #111; background: #eceef1; font-family: Arial, Helvetica, sans-serif; font-size: 10px; line-height: 1.4; }
.toolbar { max-width: 650px; margin: 24px auto 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 0 16px; font-size: 13px; } .toolbar p { margin: 0; color: #535865; } .toolbar-actions { display: flex; gap: 8px; } button { cursor: pointer; border: 1px solid #c9cdd4; border-radius: 7px; background: white; padding: 10px 16px; font: 600 13px Arial; } button.primary { background: #20232a; border-color: #20232a; color: white; }
.sheet { width: 105mm; margin: 0 auto 30px; padding: 4mm; background: white; box-shadow: 0 3px 20px #00000012; overflow-wrap: anywhere; } h1,h2,p { margin: 0; } .header { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-bottom: 9px; border-bottom: 2px solid #111; } .brand { font-size: 11px; font-weight: 800; } .brand span { display: block; font-size: 8px; font-weight: 400; letter-spacing: 1px; } h1 { font-size: 15px; letter-spacing: .4px; } .code { font-size: 9px; margin-top: 3px; } .meta { display: flex; justify-content: space-between; gap: 8px; margin: 7px 0; font-size: 8px; }
.barcode { text-align: center; border-bottom: 1px solid #111; padding: 4px 0 8px; break-inside: avoid; } .barcode svg { display: block; width: 100%; height: 15mm; margin: 0 auto; } .barcode strong { display: block; font-size: 15px; letter-spacing: 2px; } .barcode small { font-size: 8px; } .addresses { border-bottom: 1px solid #111; } .address { padding: 8px 0; } .address + .address { border-top: 1px dashed #aaa; } .caption { text-transform: uppercase; letter-spacing: .7px; font-size: 8px; font-weight: 700; margin-bottom: 3px; } .recipient { font-size: 13px; font-weight: 700; } .phone { font-size: 11px; font-weight: 600; } .address p { margin-top: 2px; } .shop { color: #333; font-size: 9px; }
table { width: 100%; border-collapse: collapse; margin-top: 7px; table-layout: fixed; } th { font-size: 8px; text-align: left; border-bottom: 1px solid #111; padding: 5px 0; } td { padding: 7px 0; border-bottom: 1px dashed #ccc; vertical-align: top; font-size: 9px; } th:first-child,td:first-child { width: 7%; } th:nth-child(2),td:nth-child(2) { width: 58%; padding-right: 5px; } th:nth-child(3),td:nth-child(3) { width: 9%; text-align: center; } th:last-child,td:last-child { width: 26%; text-align: right; } .product { font-weight: 700; } .variant { font-size: 8px; color: #444; margin-top: 2px; } thead { display: table-header-group; } tr { break-inside: avoid; }
.totals { margin-top: 8px; break-inside: avoid; } .amount { display: flex; justify-content: space-between; gap: 8px; margin: 3px 0; font-size: 9px; } .grand { border-top: 1px solid #111; margin-top: 6px; padding-top: 5px; font-size: 11px; } .collect { border: 2px solid #111; margin-top: 8px; padding: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; break-inside: avoid; } .collect strong { font-size: 20px; white-space: nowrap; } .collect .caption { margin-bottom: 1px; } .collect small { font-size: 8px; } .note { border-bottom: 1px dashed #aaa; padding: 8px 0; white-space: pre-wrap; } .void { border: 2px solid #111; margin: 8px 0; padding: 7px; font-size: 14px; text-align: center; font-weight: 800; } footer { padding-top: 8px; text-align: center; font-size: 7px; color: #555; } .count { font-size: 9px; margin-top: 6px; }
.header { padding-bottom: 5px; } .meta { margin: 4px 0; } .barcode { padding: 1px 0 4px; } .barcode svg { height: 12mm; } .barcode strong { font-size: 14px; } .address { padding: 4px 0; } .address p { margin-top: 0; } .caption { margin-bottom: 1px; } .recipient { font-size: 12px; } .phone { font-size: 10px; } table { margin-top: 4px; } th { padding: 3px 0; } td { padding: 4px 0; } .totals { margin-top: 4px; } .amount { margin: 2px 0; } .grand { margin-top: 3px; padding-top: 3px; } .collect { margin-top: 5px; padding: 5px; } .collect strong { font-size: 18px; } .note { padding: 4px 0; } footer { padding-top: 4px; } .count { margin-top: 3px; }
@media screen and (max-width: 430px) { .sheet { width: 100%; margin-bottom: 0; } .toolbar { margin-top: 16px; } }
@media print { body { background: white; } .toolbar { display: none; } .sheet { width: auto; padding: 0; margin: 0; box-shadow: none; } }
</style></head><body><div class="toolbar"><div><strong>Xem trước phiếu đơn hàng</strong><p>Khổ A6 · 105 × 148 mm</p></div><div class="toolbar-actions"><button id="close-print" type="button">Đóng</button><button id="print-order" class="primary" type="button">In / Lưu PDF</button></div></div><main class="sheet">
<header class="header"><div class="brand">BCA<span>BÁO CHÍ ONLINE</span></div><div><h1>PHIẾU ĐƠN HÀNG</h1><div class="code">${escape(order.code || order.id)}</div></div></header>
<div class="meta"><span>Ngày đặt: ${escape(date(order.createdAt))}</span></div>
${data.voided ? '<div class="void">ĐƠN ĐÃ HỦY / HOÀN TIỀN<br>KHÔNG GIAO HÀNG</div>' : ''}
<section class="barcode"><small>${escape(data.barcodeLabel)}${data.shipment ? ` · ${escape(data.shipment.carrier)}` : ' · Chưa có mã vận đơn'}</small>${barcode}<strong>${escape(data.barcodeValue)}</strong></section>
<section class="addresses"><div class="address shop"><div class="caption">Cửa hàng</div><strong>${escape(shop.name || 'Chưa có thông tin')}</strong>${shop.phone ? ` · ${escape(maskedPhone(shop.phone))}` : ''}<p>${escape(shop.address || 'Chưa có địa chỉ cửa hàng')}</p></div><div class="address"><div class="caption">Người nhận</div><p class="recipient">${escape(order.customer)}</p><p class="phone">${escape(maskedPhone(order.phone))}</p><p>${escape(order.address || 'Chưa có địa chỉ nhận hàng')}</p></div></section>
<table><thead><tr><th>#</th><th>Sản phẩm / Phân loại</th><th>SL</th><th>Thành tiền</th></tr></thead><tbody>${order.items.map((item, index) => `<tr><td>${index + 1}</td><td><div class="product">${escape(item.name)}</div>${item.variantName ? `<div class="variant">${escape(item.variantName)}</div>` : ''}${item.quantity > 1 ? `<div class="variant">Đơn giá: ${escape(money(item.price))}</div>` : ''}</td><td><strong>${escape(item.quantity)}</strong></td><td>${escape(money(item.total ?? item.price * item.quantity))}</td></tr>`).join('')}</tbody></table>
<p class="count">Tổng số lượng: <strong>${order.items.reduce((sum, item) => sum + item.quantity, 0)}</strong> sản phẩm</p>
<section class="totals">${amountRow('Tiền hàng', order.subtotal ?? merchandiseTotal(order))}${(order.discount ?? 0) > 0 ? amountRow('Giảm giá tiền hàng', order.discount!, true) : ''}${amountRow('Phí vận chuyển', order.shipping)}${(order.shippingDiscount ?? 0) > 0 ? amountRow('Giảm phí vận chuyển', order.shippingDiscount!, true) : ''}<div class="amount grand"><strong>Tổng thanh toán</strong><strong>${escape(money(order.total))}</strong></div><div class="amount"><span>${escape(order.paymentMethod ? methodLabels[order.paymentMethod] ?? order.paymentMethod : 'Chưa rõ phương thức thanh toán')}</span><strong>${escape(paymentLabels[order.paymentStatus] ?? order.paymentStatus)}</strong></div></section>
<section class="collect"><div><div class="caption">${data.codAmount === null ? 'Tiền thu hộ chưa xác định' : data.codAmount > 0 ? 'Tiền thu hộ (COD)' : 'Không thu thêm tiền'}</div><small>${data.codAmount && data.codAmount > 0 ? 'Đã bao gồm phí vận chuyển' : 'Theo trạng thái thanh toán của đơn'}</small></div><strong>${data.codAmount === null ? '—' : escape(money(data.codAmount))}</strong></section>
${order.note.trim() ? `<section class="note"><div class="caption">Ghi chú của khách hàng</div>${escape(order.note)}</section>` : ''}
<footer>Phiếu đóng gói của cửa hàng · Không thay thế hóa đơn điện tử hoặc nhãn vận chuyển của hãng.</footer>
</main></body></html>`;
}
