import { describe, expect, it } from 'vitest';
import { advanceOrders, filterOrders, filterProducts, nextStatus, orderTotal, productInput, queryValue, summarize, transitionOrder, validateShop } from '../src/features/model';
import type { Order, Product } from '../src/features/model';

const order: Order = {
  id: 'DH001', customer: 'Nguyễn Minh Anh', phone: '0901234567', address: '12 Nguyễn Huệ, TP. Hồ Chí Minh',
  createdAt: '2026-11-13T03:00:00Z', status: 'pending', shipping: 25000,
  items: [{ productId: 'p1', name: 'Trà sen', quantity: 2, price: 120000 }],
};
const product: Product = { id: 'p1', name: 'Trà sen', price: 120000, stock: 8, active: true, category: 'Đồ uống', art: 'tea' };

describe('seller orders', () => {
  it('ignores repeated confirmation instead of advancing twice or crashing', () => {
    const confirmed = advanceOrders([order], order.id, 'ready_to_ship');
    expect(advanceOrders(confirmed, order.id, 'ready_to_ship')[0].status).toBe('ready_to_ship');
    expect(advanceOrders(confirmed, order.id, 'completed')[0].status).toBe('ready_to_ship');
  });
  it('advances only pending → ready_to_ship → shipping', () => {
    const ready = transitionOrder(order, 'ready_to_ship');
    expect(ready.status).toBe('ready_to_ship');
    expect(transitionOrder(ready, 'shipping').status).toBe('shipping');
    expect(order.status).toBe('pending');
  });
  it.each(['shipping', 'completed', 'cancelled', 'pending'] as const)('rejects transition from pending to %s', status => {
    expect(() => transitionOrder(order, status)).toThrow();
  });
  it.each(['shipping', 'completed', 'cancelled'] as const)('does not offer seller advancement for %s', status => {
    expect(nextStatus(status)).toBeNull();
  });
  it('includes shipping in COD total', () => expect(orderTotal(order)).toBe(265000));
  it('combines accent-insensitive customer search and status filter', () => {
    expect(filterOrders([order], 'nguyen minh', 'pending')).toHaveLength(1);
    expect(filterOrders([order], 'dh001', 'shipping')).toHaveLength(0);
    expect(filterOrders([order], 'không có', 'all')).toHaveLength(0);
  });
  it('includes cancelled and refunded orders in the dashboard returns filter', () => {
    const cancelled = { ...order, id: 'cancelled', status: 'cancelled' as const };
    const refunded = { ...order, id: 'refunded', status: 'refunded' as const };
    expect(filterOrders([order, cancelled, refunded], '', 'returned').map(item => item.id)).toEqual(['cancelled', 'refunded']);
  });
  it('separates carrier returns from the combined cancellation and return group', () => {
    const orders: Order[] = [order, ...(['cancelled', 'refunded', 'returned'] as const).map(status => ({ ...order, id: status, status }))];
    expect(filterOrders(orders, '', 'returned').map(item => item.id)).toEqual(['cancelled', 'refunded', 'returned']);
    expect(filterOrders(orders, '', 'carrier_returned').map(item => item.id)).toEqual(['returned']);
    expect(filterOrders(orders, 'không có', 'carrier_returned')).toHaveLength(0);
  });
  it('counts pending work and recognizes only completed merchandise as revenue', () => {
    const summary = summarize([order, { ...order, id: 'DH002', status: 'completed' }, { ...order, id: 'DH003', status: 'cancelled' }], [product, { ...product, id: 'p2', stock: 0 }]);
    expect(summary.revenue).toBe(240000);
    expect(summary.pending).toBe(1);
    expect(summary.lowStock).toBe(1);
    expect(summary.totalOrders).toBe(3);
  });
});

describe('query parameters', () => {
  it('uses one value for repeated parameters and defaults missing values', () => {
    expect(queryValue(['tra', 'ca phe'])).toBe('tra');
    expect(queryValue(undefined)).toBe('');
  });
});

describe('seller product validation', () => {
  it('trims name and converts valid price and stock', () => {
    expect(productInput({ name: '  Trà sen  ', price: '120000', stock: '0' })).toEqual({ name: 'Trà sen', price: 120000, stock: 0 });
  });
  it.each(['', '  ', 'x'.repeat(121)])('rejects invalid name %j', name => {
    expect(() => productInput({ name, price: '100', stock: '2' })).toThrow();
  });
  it.each(['', ' ', '0', '-1', 'NaN', 'Infinity', '1e309', '12abc', '1.5', '0x10', '9007199254740992'])('rejects invalid VND price %j', price => {
    expect(() => productInput({ name: 'Trà', price, stock: '2' })).toThrow();
  });
  it.each(['', '-1', '1.5', 'NaN', 'Infinity', 'abc', '1e3', '9007199254740992'])('rejects invalid stock %j', stock => {
    expect(() => productInput({ name: 'Trà', price: '1000', stock })).toThrow();
  });
  it('filters independent sale states and searches without accents', () => {
    const products = [product, { ...product, id: 'p2', stock: 0 }, { ...product, id: 'p3', active: false }];
    expect(filterProducts(products, 'tra sen', 'active').map(p => p.id)).toEqual(['p1']);
    expect(filterProducts(products, '', 'out').map(p => p.id)).toEqual(['p2']);
    expect(filterProducts(products, '', 'hidden').map(p => p.id)).toEqual(['p3']);
  });
});

describe('shop validation', () => {
  it('trims valid shop information', () => {
    expect(validateShop({ name: ' BCA Shop ', phone: '0901234567', address: ' 12 Nguyễn Huệ ' }).name).toBe('BCA Shop');
  });
  it('rejects empty name, empty address and invalid phone', () => {
    expect(() => validateShop({ name: '', phone: '0901234567', address: '12 Nguyễn Huệ' })).toThrow();
    expect(() => validateShop({ name: 'Shop', phone: 'abc', address: '12 Nguyễn Huệ' })).toThrow();
    expect(() => validateShop({ name: 'Shop', phone: '0901234567', address: ' ' })).toThrow();
  });
});
