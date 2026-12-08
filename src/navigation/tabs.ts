import { ClipboardList, Handshake, LayoutDashboard, MessageCircle, Package, Store } from 'lucide-react-native';

export const DESKTOP_HEADER_WIDTH = 1024;
export const sellerTabs = [
  { name: 'index', href: '/', title: 'Tổng quan', Icon: LayoutDashboard, detailPrefix: undefined },
  { name: 'orders', href: '/orders', title: 'Đơn hàng', Icon: ClipboardList, detailPrefix: '/order/' },
  { name: 'products', href: '/products', title: 'Sản phẩm', Icon: Package, detailPrefix: '/product/' },
  { name: 'affiliate', href: '/affiliate', title: 'Affiliate', Icon: Handshake, detailPrefix: undefined },
  { name: 'messages', href: '/messages', title: 'Tin nhắn', Icon: MessageCircle, detailPrefix: undefined },
  { name: 'store', href: '/store', title: 'Cửa hàng', Icon: Store, detailPrefix: undefined },
] as const;
