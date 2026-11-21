export const MAX_PRODUCT_IMAGES = 5;
export const MAX_PRODUCT_VARIANTS = 100;
export const MAX_SPECIFICATION_TEXT = 20000;
export const OTHER_BRAND_ID = '00000000-0000-0000-0000-000000000000';
export type ProductChoice = { id: string; name: string; parentId: string | null; slug?: string };
export type ProductCreateOptions = { brands: ProductChoice[]; categories: ProductChoice[]; supportsVariants: boolean; supportsFreeText: boolean };
export type ProductVariantDraft = { key: string; name: string; price: string; salePrice: string; stock: string };
export type ProductCreateDraft = {
  name: string; brandId: string; categoryId: string; description: string;
  price: string; salePrice: string; stock: string; imageUrls: string[]; isActive: boolean; specificationText: string;
  shippingWeightGrams: string; shippingLengthCm: string; shippingWidthCm: string; shippingHeightCm: string;
  hasVariants: boolean; variants: ProductVariantDraft[];
};
export type SellerVariantCreateInput = { name: string; price: number; salePrice: number | null; stock: number };
export type SellerProductCreateInput = Omit<ProductCreateDraft, 'hasVariants' | 'variants' | 'price' | 'salePrice' | 'stock' | 'shippingWeightGrams' | 'shippingLengthCm' | 'shippingWidthCm' | 'shippingHeightCm'> & {
  requestId: string; price: number; salePrice: number | null; stock: number;
  shippingWeightGrams: number; shippingLengthCm: number; shippingWidthCm: number; shippingHeightCm: number;
  variants?: SellerVariantCreateInput[];
  useOtherBrand?: boolean;
};
export const emptyProductVariant = (key: string): ProductVariantDraft => ({ key, name: '', price: '', salePrice: '', stock: '0' });
export const emptyProductDraft = (): ProductCreateDraft => ({ name: '', brandId: '', categoryId: '', description: '', price: '', salePrice: '', stock: '0', imageUrls: [''], isActive: true,
  shippingWeightGrams: '', shippingLengthCm: '', shippingWidthCm: '', shippingHeightCm: '', specificationText: '', hasVariants: false, variants: [] });
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const object = (value: unknown): Record<string, unknown> => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Dữ liệu danh mục không hợp lệ.'); return value as Record<string, unknown>; };
const text = (value: unknown): string => { if (typeof value !== 'string') throw new Error('Dữ liệu danh mục không hợp lệ.'); return value; };
export function mapProductCreateOptions(value: unknown): ProductCreateOptions {
  const source = object(value);
  const choices = (values: unknown) => {
    if (!Array.isArray(values)) throw new Error('Dữ liệu danh mục không hợp lệ.');
    return values.map(value => {
      const item = object(value); const id = text(item.id); const name = text(item.name); const parentId = item.parentId == null ? null : text(item.parentId);
      if (!uuid.test(id) || !name.trim() || parentId !== null && !uuid.test(parentId)) throw new Error('Lựa chọn danh mục không hợp lệ.');
      return { id, name, parentId, ...(item.slug == null ? {} : { slug: text(item.slug) }) };
    });
  };
  const brands = choices(source.brands).filter(brand => brand.id !== OTHER_BRAND_ID);
  if (source.supportsOtherBrand === true) brands.push({ id: OTHER_BRAND_ID, name: 'Khác / Chưa có trong danh sách', parentId: null });
  return { brands, categories: choices(source.categories), supportsVariants: source.supportsVariants === true, supportsFreeText: source.supportsFreeText === true };
}
export function categoryChoices(categories: ProductChoice[]): ProductChoice[] {
  const all = new Map(categories.map(c => [c.id, c]));
  return categories.map(category => {
    const names = [category.name]; const seen = new Set([category.id]); let parent = category.parentId;
    while (parent && all.has(parent) && seen.size <= 32) {
      if (seen.has(parent)) throw new Error('Cấu trúc danh mục không hợp lệ.');
      seen.add(parent); const item = all.get(parent)!; names.unshift(item.name); parent = item.parentId;
    }
    return { ...category, name: names.join(' / ') };
  });
}
const integer = (value: string, min: number, max = Number.MAX_SAFE_INTEGER) => /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) >= min && Number(value) <= max;
const imageUrl = (value: string) => { try { const url = new URL(value.trim()); return value.trim().length <= 2000 && url.protocol === 'https:' && !url.username && !url.password; } catch { return false; } };
export function validateProductDraft(draft: ProductCreateDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.name.trim() || draft.name.trim().length > 250) errors.name = 'Nhập tên sản phẩm, tối đa 250 ký tự.';
  if (!uuid.test(draft.brandId)) errors.brandId = 'Vui lòng chọn thương hiệu.';
  if (!uuid.test(draft.categoryId)) errors.categoryId = 'Vui lòng chọn danh mục.';
  if (draft.description.trim().length > 20000) errors.description = 'Mô tả tối đa 20.000 ký tự.';
  if (draft.specificationText.length > MAX_SPECIFICATION_TEXT) errors.specificationText = 'Thông số tối đa 20.000 ký tự.';
  const commercial = (values: { price: string; salePrice: string; stock: string }, prefix: string) => {
    if (!integer(values.price, 1)) errors[prefix + 'price'] = 'Giá bán phải là số nguyên dương (VNĐ).';
    if (values.salePrice.trim() && (!integer(values.salePrice, 1) || Number(values.salePrice) > Number(values.price))) errors[prefix + 'salePrice'] = 'Giá khuyến mãi phải lớn hơn 0 và không vượt giá bán.';
    if (!integer(values.stock, 0, 2147483647)) errors[prefix + 'stock'] = 'Tồn kho phải là số nguyên không âm.';
  };
  if (!draft.hasVariants) commercial(draft, '');
  else {
    if (!draft.variants.length || draft.variants.length > MAX_PRODUCT_VARIANTS) errors.variants = 'Cần từ 1 đến 100 phân loại.';
    const names = new Set<string>(); let total = 0;
    draft.variants.forEach((variant, index) => {
      const prefix = `variants.${index}.`; const name = variant.name.trim();
      if (!name || name.length > 150 || /[\x00-\x1f\x7f]/.test(name)) errors[prefix + 'name'] = 'Nhập tên phân loại, tối đa 150 ký tự.';
      const normalized = name.normalize().replace(/\s+/g, ' ').toUpperCase();
      if (names.has(normalized)) errors.variants = 'Các phân loại không được trùng tên.';
      names.add(normalized); commercial(variant, prefix); total += Number(variant.stock) || 0;
    });
    if (total > 2147483647) errors.variants = 'Tổng tồn kho vượt quá giới hạn cho phép.';
  }
  if (draft.imageUrls.length < 1 || draft.imageUrls.length > MAX_PRODUCT_IMAGES || draft.imageUrls.some(url => !imageUrl(url)) || new Set(draft.imageUrls.map(url => url.trim())).size !== draft.imageUrls.length) errors.imageUrls = 'Cần từ 1 đến 5 ảnh HTTPS hợp lệ, không trùng nhau.';
  for (const key of ['shippingWeightGrams', 'shippingLengthCm', 'shippingWidthCm', 'shippingHeightCm'] as const) {
    const max = key === 'shippingWeightGrams' ? 50000 : 200;
    if (!integer(draft[key], 1, max)) errors[key] = `Nhập số nguyên từ 1 đến ${max.toLocaleString('vi-VN')}.`;
  }
  return errors;
}
export function buildCreateProductInput(requestId: string, draft: ProductCreateDraft): SellerProductCreateInput {
  const errors = validateProductDraft(draft);
  if (!uuid.test(requestId) || Object.keys(errors).length) throw new Error(Object.values(errors)[0] ?? 'Yêu cầu tạo sản phẩm không hợp lệ.');
  const variants = draft.hasVariants ? draft.variants.map(variant => ({ name: variant.name.trim(), price: Number(variant.price), salePrice: variant.salePrice.trim() ? Number(variant.salePrice) : null, stock: Number(variant.stock) })) : undefined;
  return { requestId, name: draft.name.trim(), brandId: draft.brandId, ...(draft.brandId === OTHER_BRAND_ID ? { useOtherBrand: true } : {}), categoryId: draft.categoryId, description: draft.description.trim(), specificationText: draft.specificationText.trim(),
    price: variants ? Math.min(...variants.map(v => v.price)) : Number(draft.price), salePrice: variants ? null : draft.salePrice.trim() ? Number(draft.salePrice) : null,
    stock: variants ? variants.reduce((sum, v) => sum + v.stock, 0) : Number(draft.stock), imageUrls: draft.imageUrls.map(url => url.trim()), isActive: draft.isActive,
    shippingWeightGrams: Number(draft.shippingWeightGrams), shippingLengthCm: Number(draft.shippingLengthCm), shippingWidthCm: Number(draft.shippingWidthCm), shippingHeightCm: Number(draft.shippingHeightCm), ...(variants ? { variants } : {}) };
}
