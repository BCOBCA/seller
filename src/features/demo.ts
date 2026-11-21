import type { Order, Product, Shop } from './model';

export const demoShop: Shop = { name: 'BCA Official Store', phone: '0901234567', address: '12 Nguyễn Huệ, phường Sài Gòn, TP. Hồ Chí Minh' };
export const demoProducts: Product[] = [
  { id: 'SP001', name: 'Trà sen Tây Hồ · Hộp 100g', price: 185000, stock: 48, active: true, category: 'Đồ uống', art: 'tea' },
  { id: 'SP002', name: 'Áo polo BCA · Phiên bản cơ bản', price: 320000, stock: 24, active: true, category: 'Thời trang', art: 'shirt' },
  { id: 'SP003', name: 'Cà phê rang mộc · Túi 250g', price: 125000, stock: 3, active: true, category: 'Đồ uống', art: 'coffee' },
  { id: 'SP004', name: 'Hộp quà Hương Việt', price: 450000, stock: 0, active: true, category: 'Quà tặng', art: 'gift' },
  { id: 'SP005', name: 'Trà lài tự nhiên · Hộp 100g', price: 145000, stock: 16, active: false, category: 'Đồ uống', art: 'tea' },
];
const tea = { productId: 'SP001', name: 'Trà sen Tây Hồ · Hộp 100g', quantity: 2, price: 185000 };
const coffee = { productId: 'SP003', name: 'Cà phê rang mộc · Túi 250g', quantity: 1, price: 125000 };
export const demoOrders: Order[] = [
  { id: 'BCA26011308', customer: 'Nguyễn Minh Anh', phone: '0912345678', address: '24 Lê Lợi, phường Sài Gòn, TP. Hồ Chí Minh', status: 'pending', shipping: 25000, createdAt: '2026-11-13T03:32:00Z', items: [tea, coffee] },
  { id: 'BCA26011307', customer: 'Trần Hoàng Nam', phone: '0987654321', address: '18 Trần Phú, phường Hải Châu, Đà Nẵng', status: 'pending', shipping: 30000, createdAt: '2026-11-13T02:15:00Z', items: [{ productId: 'SP002', name: 'Áo polo BCA · Phiên bản cơ bản', price: 320000, quantity: 1 }] },
  { id: 'BCA26011306', customer: 'Lê Thu Hà', phone: '0903456789', address: '36 Kim Mã, phường Ngọc Hà, Hà Nội', status: 'ready_to_ship', shipping: 30000, createdAt: '2026-11-13T01:40:00Z', items: [tea] },
  { id: 'BCA26011205', customer: 'Phạm Quang Huy', phone: '0934567890', address: '10 Lý Thường Kiệt, phường Ninh Kiều, Cần Thơ', status: 'shipping', shipping: 25000, createdAt: '2026-11-12T04:00:00Z', items: [coffee] },
  { id: 'BCA26011104', customer: 'Đỗ Ngọc Mai', phone: '0945678901', address: '42 Nguyễn Trãi, phường Bến Thành, TP. Hồ Chí Minh', status: 'completed', shipping: 25000, createdAt: '2026-11-11T07:00:00Z', items: [tea, coffee] },
  { id: 'BCA26011003', customer: 'Vũ Đức Thành', phone: '0956789012', address: '15 Huỳnh Thúc Kháng, phường Láng, Hà Nội', status: 'completed', shipping: 30000, createdAt: '2026-11-10T02:00:00Z', items: [{ ...tea, quantity: 3 }] },
  { id: 'BCA26011002', customer: 'Bùi Thảo Linh', phone: '0967890123', address: '20 Phan Đình Phùng, phường Đà Lạt, Lâm Đồng', status: 'cancelled', shipping: 30000, createdAt: '2026-11-10T01:00:00Z', items: [coffee] },
];
