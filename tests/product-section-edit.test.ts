import { describe, expect, it } from 'vitest';
import { buildProductSectionInput, productEditDraft, validateProductSection } from '../src/features/product-section-edit';
import type { ProductDetail } from '../src/features/product-detail';
const product = { id: 'p', name: 'Product', categoryId: '11111111-1111-4111-8111-111111111111', description: 'Original', imageUrls: ['https://images.example.test/a.png'],
  active: true, updatedAt: '2026-11-14T01:00:00.123456Z', shippingWeightGrams: 200, shippingLengthCm: 20, shippingWidthCm: 15, shippingHeightCm: 5,
  variants: [{ id: 'v1', name: 'M', price: 10000, salePrice: null, stock: 5, reserved: 3 }, { id: 'v2', name: 'L', price: 15000, salePrice: 12000, stock: 2, reserved: 0 }],
  specifications: [{ name: 'Details', items: [{ key: 'free_text', label: 'Details', value: 'Material: cotton\nCare: wash gently' }] }] } as ProductDetail;
describe('product section edits', () => {
  it('adds new variants and explicitly removes omitted variants without changing existing inventory', () => {
    const draft = productEditDraft(product);
    draft.variants = [draft.variants[0], { id: 'new:1', name: ' XL ', price: '22000', salePrice: '', stock: '4' }];
    expect(validateProductSection('variants', draft, product)).toEqual({});
    expect(buildProductSectionInput('variants', draft, product)).toEqual({ expectedUpdatedAt: product.updatedAt,
      removedVariantIds: ['v2'], variants: [{ id: 'v1', name: 'M', price: 10000, salePrice: null },
        { id: null, name: 'XL', price: 22000, salePrice: null, stock: 4 }] });
    expect(validateProductSection('stock', draft, product).variants).toBeTruthy();
  });
  it('rejects reserved removals, empty lists, foreign IDs, duplicate IDs and invalid new inventory', () => {
    const draft = productEditDraft(product);
    expect(validateProductSection('variants', { ...draft, variants: [draft.variants[1]] }, product).variants).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: [] }, product).variants).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: [...draft.variants, { ...draft.variants[1], id: 'foreign', name: 'XL' }] }, product).variants).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: [draft.variants[0], draft.variants[0]] }, product).variants).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: [...draft.variants, { id: 'new:1', name: 'XL', price: '20000', salePrice: '', stock: '-1' }] }, product)['variants.2.stock']).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: Array.from({length: 101}, (_, i) => ({ id: `new:${i}`, name: `Size ${i}`, price: '20000', salePrice: '', stock: '0' })) }, product).variants).toBeTruthy();
  });
  it('sends only selected fields with the exact server version', () => {
    const draft = { ...productEditDraft(product), description: ' Updated ', name: 'Do not send' };
    expect(buildProductSectionInput('description', draft, product)).toEqual({ expectedUpdatedAt: product.updatedAt, description: 'Updated' });
    expect(buildProductSectionInput('stock', draft, product)).toEqual({ expectedUpdatedAt: product.updatedAt, variants: [{ id: 'v1', stock: 5 }, { id: 'v2', stock: 2 }] });
    expect(productEditDraft(product).specificationText).toContain('\n');
  });
  it('rejects stock below held quantity, duplicate names, noninteger prices and a sixth photo', () => {
    const draft = productEditDraft(product);
    expect(validateProductSection('stock', { ...draft, variants: [{ ...draft.variants[0], stock: '2' }, draft.variants[1]] }, product)['variants.0.stock']).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: [{ ...draft.variants[0], name: 'same' }, { ...draft.variants[1], name: ' SAME ' }] }, product).variants).toBeTruthy();
    expect(validateProductSection('variants', { ...draft, variants: [{ ...draft.variants[0], price: '1e5' }, draft.variants[1]] }, product)['variants.0.price']).toBeTruthy();
    expect(validateProductSection('images', { ...draft, imageUrls: Array(6).fill('https://images.example.test/a.png') }, product).imageUrls).toBeTruthy();
    expect(validateProductSection('shipping', { ...draft, shippingWeightGrams: '50001' }, product).shippingWeightGrams).toBeTruthy();
  });
});
