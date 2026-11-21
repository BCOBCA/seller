import { describe, expect, it } from 'vitest';
import { buildCreateProductInput, emptyProductDraft, MAX_PRODUCT_IMAGES, validateProductDraft } from '../src/features/product-create';
import { productSpecificationSuggestion } from '../src/features/product-specification-suggestions';

const id = '11111111-1111-4111-8111-111111111111';
const base = () => ({ ...emptyProductDraft(), brandId: id, categoryId: id, name: 'Áo thun', price: '100000', stock: '1', imageUrls: ['https://images.example.test/a.png'],
  shippingWeightGrams: '200', shippingLengthCm: '20', shippingWidthCm: '15', shippingHeightCm: '5' });

describe('flexible product versions and free-form details', () => {
  it('allows five images and rejects a sixth', () => {
    expect(MAX_PRODUCT_IMAGES).toBe(5);
    expect(validateProductDraft({ ...base(), imageUrls: Array.from({ length: 5 }, (_, i) => `https://images.example.test/${i}.png`) })).toEqual({});
    expect(validateProductDraft({ ...base(), imageUrls: Array.from({ length: 6 }, (_, i) => `https://images.example.test/${i}.png`) }).imageUrls).toBeTruthy();
  });
  it('sends each version price and stock independently without applying a global price', () => {
    const draft = { ...base(), hasVariants: true, price: '', stock: '', variants: [
      { key: 'a', name: ' Trắng / M ', price: '120000', salePrice: '', stock: '3' },
      { key: 'b', name: 'Trắng / L', price: '150000', salePrice: '135000', stock: '4' },
    ] };
    expect(validateProductDraft(draft)).toEqual({});
    const input = buildCreateProductInput(id, draft);
    expect(input.variants).toEqual([{ name: 'Trắng / M', price: 120000, salePrice: null, stock: 3 }, { name: 'Trắng / L', price: 150000, salePrice: 135000, stock: 4 }]);
    expect(input.stock).toBe(7); expect(input.variants![0]).not.toHaveProperty('key');
    expect(validateProductDraft({ ...draft, variants: [draft.variants[0], { ...draft.variants[1], name: 'trắng / m' }] }).variants).toBeTruthy();
    expect(validateProductDraft({ ...draft, variants: [{ ...draft.variants[0], price: '0' }] })['variants.0.price']).toBeTruthy();
    expect(validateProductDraft({ ...draft, variants: [] }).variants).toBeTruthy();
  });
  it('preserves free text and does not require typed category fields', () => {
    const specificationText = 'Chất liệu: cotton\nSize: M, L\nCó thể sửa mọi dòng theo sản phẩm.';
    const input = buildCreateProductInput(id, { ...base(), specificationText });
    expect(input.specificationText).toBe(specificationText);
    expect(input).not.toHaveProperty('specifications'); expect(input).not.toHaveProperty('variantAttributes');
    expect(validateProductDraft({ ...base(), specificationText: 'x'.repeat(20001) }).specificationText).toBeTruthy();
  });
  it('offers category-specific outlines without filling fabricated facts', () => {
    const fashion = productSpecificationSuggestion(id, [{ id, name: 'Thời trang', slug: 'thoi-trang', parentId: null }]);
    const electronics = productSpecificationSuggestion(id, [{ id, name: 'Điện thoại', slug: 'dien-thoai', parentId: null }]);
    expect(fashion).toContain('Chất liệu:'); expect(fashion).not.toContain('RAM:');
    expect(electronics).toContain('RAM:'); expect(electronics).not.toContain('Cotton');
    expect(productSpecificationSuggestion(id, [{ id, name: 'Danh mục mới', slug: 'custom-category', parentId: null }])).toContain('Đặc điểm');
  });
});
