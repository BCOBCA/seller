import { describe, expect, it } from 'vitest';
import { buildCreateProductInput, emptyProductDraft, mapProductCreateOptions, validateProductDraft } from '../src/features/product-create';
import { SellerApi } from '../src/services/client';

const id = '11111111-1111-4111-8111-111111111111';
const category = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const draft = () => ({ ...emptyProductDraft(), name: ' Trà sen ', brandId: id, categoryId: category, price: '150000', stock: '12',
  imageUrls: [' https://images.example.test/front.png ', 'https://images.example.test/back.png'],
  shippingWeightGrams: '300', shippingLengthCm: '20', shippingWidthCm: '15', shippingHeightCm: '10' });

describe('seller product creation', () => {
  it('requires real catalog choices, valid images, integer VND prices, stock and shipping bounds', () => {
    expect(validateProductDraft(draft())).toEqual({});
    const invalid = validateProductDraft({ ...draft(), name: ' ', brandId: '', categoryId: '', price: '1e8', stock: '-1', imageUrls: ['javascript:bad'], shippingWeightGrams: '0', shippingLengthCm: '201' });
    for (const key of ['name', 'brandId', 'categoryId', 'price', 'stock', 'imageUrls', 'shippingWeightGrams', 'shippingLengthCm']) expect(invalid[key]).toBeTruthy();
    expect(validateProductDraft({ ...draft(), salePrice: '150001' }).salePrice).toBeTruthy();
    expect(validateProductDraft({ ...draft(), imageUrls: [] }).imageUrls).toBeTruthy();
    expect(validateProductDraft({ ...draft(), imageUrls: ['https://user:secret@example.test/a.png'] }).imageUrls).toBeTruthy();
  });

  it('builds a trimmed store-independent request and preserves primary image order', () => {
    const input = buildCreateProductInput(requestId, { ...draft(), salePrice: '120000', isActive: false });
    expect(input).toMatchObject({ requestId, name: 'Trà sen', price: 150000, salePrice: 120000, stock: 12, isActive: false, shippingWeightGrams: 300 });
    expect(input.imageUrls[0]).toBe('https://images.example.test/front.png');
    expect(input).not.toHaveProperty('storeId'); expect(input).not.toHaveProperty('isFeatured'); expect(input).not.toHaveProperty('ownerAccountId');
    expect(input).not.toHaveProperty('shortDescription');
    expect(emptyProductDraft()).not.toHaveProperty('shortDescription');
    expect(() => buildCreateProductInput(requestId, emptyProductDraft())).toThrow();
  });

  it('rejects malformed options and posts only to the scoped seller endpoint', async () => {
    const catalog = { brands: [], categories: [] };
    expect(mapProductCreateOptions(catalog).supportsFreeText).toBe(false);
    expect(mapProductCreateOptions(catalog).brands).toEqual([]);
    const other = mapProductCreateOptions({ ...catalog, supportsOtherBrand: true }).brands[0];
    expect(other.id).toBe('00000000-0000-0000-0000-000000000000');
    expect(buildCreateProductInput(requestId, { ...draft(), brandId: other.id })).toMatchObject({ brandId: other.id, useOtherBrand: true });
    expect(buildCreateProductInput(requestId, draft())).not.toHaveProperty('useOtherBrand');
    expect(mapProductCreateOptions({ ...catalog, supportsFreeText: true, supportsVariants: true })).toMatchObject({ supportsFreeText: true, supportsVariants: true });
    expect(mapProductCreateOptions({ brands: [{ id, name: 'Brand', parentId: null }], categories: [{ id: category, name: 'Tea', parentId: null }] }).brands[0].id).toBe(id);
    expect(() => mapProductCreateOptions({ brands: [{}], categories: [] })).toThrow();
    const input = buildCreateProductInput(requestId, draft());
    let sent: RequestInit | undefined;
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      expect(url).toBe('http://localhost:5000/api/seller/stores/shop/products'); sent = init;
      return new Response(JSON.stringify({ success: true, data: { id: 'new-product' } }), { status: 201, headers: { 'Content-Type': 'application/json' } });
    });
    await expect(api.createProduct('shop', input)).resolves.toEqual({ id: 'new-product' });
    expect(sent?.method).toBe('POST'); expect(JSON.parse(String(sent?.body))).toEqual(input);
  });
});
