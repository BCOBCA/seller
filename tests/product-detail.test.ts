import { describe, expect, it } from 'vitest';
import { mapProductDetail } from '../src/features/product-detail';
const input = () => ({ product: { id: 'p', name: 'Product', price: 10000, stock: 3, active: false, category: 'Fashion', imageUrl: '', variantCount: 1 },
  sku: 'REAL-SKU', description: '<b>Plain description</b>\nCare instructions', imageUrls: ['https://images.example.test/one.png'],
  variants: [{ id: 'v', name: 'White / M', sku: 'REAL-V', price: 12000, salePrice: 10000, stock: 5, reserved: 2, available: 3, active: true }],
  specifications: [{ name: 'Details', items: [{ key: 'free_text', label: 'Details', value: 'Material: cotton\nWash gently' }] }],
  shippingWeightGrams: 200, shippingLengthCm: 20, shippingWidthCm: null, shippingHeightCm: null, createdAt: '2026-11-14T01:00:00Z', updatedAt: '2026-11-14T02:00:00Z' });
describe('seller product detail contract', () => {
  it('keeps actual prices, reserved inventory and free text without fabricated short descriptions or metrics', () => {
    const detail = mapProductDetail(input());
    expect(detail.active).toBe(false); expect(detail.variants[0].available).toBe(3); expect(detail.description).toContain('<b>');
    expect(detail.specifications[0].items[0].value).toContain('\n'); expect(detail.shippingWidthCm).toBeNull();
    expect(detail).not.toHaveProperty('shortDescription'); expect(detail).not.toHaveProperty('views');
    expect(detail.supportsSectionUpdates).toBe(false);
    expect(mapProductDetail({ ...input(), categoryId: '11111111-1111-4111-8111-111111111111', supportsSectionUpdates: true }).supportsSectionUpdates).toBe(true);
  });
  it('rejects unsafe image URLs, malformed inventory/prices and non-scalar specifications', () => {
    expect(() => mapProductDetail({ ...input(), imageUrls: ['javascript:alert(1)'] })).toThrow();
    expect(() => mapProductDetail({ ...input(), product: { ...input().product, imageUrl: 'https://user:password@example.test/a.png' }, imageUrls: [] })).toThrow();
    expect(() => mapProductDetail({ ...input(), variants: [{ ...input().variants[0], reserved: -1 }] })).toThrow();
    expect(() => mapProductDetail({ ...input(), variants: [{ ...input().variants[0], salePrice: 13000 }] })).toThrow();
    expect(() => mapProductDetail({ ...input(), specifications: [{ name: 'Bad', items: [{ key: 'x', label: 'X', value: {} }] }] })).toThrow();
  });
});
