export type OrderStatus = 'pending' | 'ready_to_ship' | 'shipping' | 'delivered' | 'completed' | 'cancelled' | 'refunded' | 'returned' | 'delivery_failed';
export type OrderFilter = OrderStatus | 'all' | 'carrier_returned';
export type ProductFilter = 'all' | 'active' | 'out' | 'hidden';
export type ProductArt = 'tea' | 'shirt' | 'coffee' | 'gift';
export type Product = { id: string; name: string; price: number; stock: number; active: boolean; category: string; art: ProductArt; imageUrl?: string; variantCount?: number };
export type OrderItem = { productId: string; name: string; quantity: number; price: number; total?: number };
export type Order = {
  id: string; customer: string; phone: string; address: string; createdAt: string;
  status: OrderStatus; shipping: number; items: OrderItem[]; code?: string; total?: number; subtotal?: number; discount?: number; shippingDiscount?: number;
};
export type Shop = { name: string; phone: string; address: string };
export const statusLabels: Record<OrderStatus, string> = {
  delivery_failed: 'Giao thất bại do sự cố',
  pending: 'Chờ xác nhận', ready_to_ship: 'Chờ giao hàng', shipping: 'Đang giao', delivered: 'Hoàn thành', completed: 'Hoàn thành', cancelled: 'Đã hủy', refunded: 'Đã hoàn tiền', returned: 'Vận chuyển hoàn về shop',
};
export const productFilters: { key: ProductFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' }, { key: 'active', label: 'Đang bán' }, { key: 'out', label: 'Hết hàng' }, { key: 'hidden', label: 'Tạm ẩn' },
];

export function nextStatus(status: OrderStatus): OrderStatus | null {
  return status === 'pending' ? 'ready_to_ship' : status === 'ready_to_ship' ? 'shipping' : null;
}

export function transitionOrder(order: Order, status: OrderStatus): Order {
  if (nextStatus(order.status) !== status) throw new Error('Không thể chuyển trạng thái đơn hàng này.');
  return { ...order, status };
}

// A repeated UI event must not advance an already-confirmed order or crash the app.
export function advanceOrders(orders: Order[], id: string, status: OrderStatus): Order[] {
  return orders.map(order => order.id === id && nextStatus(order.status) === status ? transitionOrder(order, status) : order);
}

export function queryValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export const merchandiseTotal = (order: Order) => order.items.reduce((total, item) => total + item.quantity * item.price, 0);
export const orderTotal = (order: Order) => order.total ?? merchandiseTotal(order) + order.shipping;
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

export function filterOrders(orders: Order[], query: string, status: OrderFilter): Order[] {
  const search = normalize(query);
  return orders.filter(order => (status === 'carrier_returned' ? order.status === 'returned'
    : status === 'all' || order.status === status || (status === 'completed' && order.status === 'delivered') || (status === 'returned' && (order.status === 'cancelled' || order.status === 'refunded')))
    && normalize(`${order.code ?? order.id} ${order.customer}`).includes(search));
}

export function filterProducts(products: Product[], query: string, filter: ProductFilter): Product[] {
  return products.filter(product => normalize(product.name).includes(normalize(query)) && (
    filter === 'all' || (filter === 'active' && product.active && product.stock > 0) ||
    (filter === 'out' && product.active && product.stock === 0) || (filter === 'hidden' && !product.active)
  ));
}

export function productInput(input: { name: string; price: string; stock: string }) {
  const name = input.name.trim();
  if (!name || name.length > 120) throw new Error('Tên sản phẩm cần từ 1 đến 120 ký tự.');
  const price = Number(input.price.trim());
  if (!/^\d+$/.test(input.price.trim()) || !Number.isSafeInteger(price) || price <= 0) {
    throw new Error('Giá bán phải là số nguyên dương (VNĐ), không nhập dấu phân cách.');
  }
  const stock = Number(input.stock.trim());
  if (!/^\d+$/.test(input.stock.trim()) || !Number.isSafeInteger(stock)) {
    throw new Error('Tồn kho phải là số nguyên từ 0, không nhập dấu phân cách.');
  }
  return { name, price, stock };
}

export function validateShop(shop: Shop): Shop {
  const name = shop.name.trim();
  const address = shop.address.trim();
  const phone = shop.phone.trim();
  if (!name || name.length > 80) throw new Error('Tên cửa hàng cần từ 1 đến 80 ký tự.');
  if (!/^(0\d{9}|\+84\d{9})$/.test(phone)) throw new Error('Nhập số điện thoại Việt Nam hợp lệ (10 số hoặc +84).');
  if (!address || address.length > 240) throw new Error('Địa chỉ cần từ 1 đến 240 ký tự.');
  return { name, phone, address };
}

export function summarize(orders: Order[], products: Product[]) {
  return {
    revenue: orders.filter(order => order.status === 'completed').reduce((sum, order) => sum + merchandiseTotal(order), 0),
    totalOrders: orders.length,
    pending: orders.filter(order => order.status === 'pending').length,
    ready: orders.filter(order => order.status === 'ready_to_ship').length,
    shipping: orders.filter(order => order.status === 'shipping').length,
    lowStock: products.filter(product => product.active && product.stock <= 5).length,
  };
}
