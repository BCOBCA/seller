import type { ProductDetail } from './product-detail';

export type ProductEditSection = 'basic' | 'images' | 'description' | 'variants' | 'stock' | 'info' | 'shipping' | 'status';
export const productEditTitles: Record<ProductEditSection, string> = { basic: 'Thông tin cơ bản', images: 'Ảnh sản phẩm', description: 'Mô tả', variants: 'Phân loại & Giá', stock: 'Tồn kho', info: 'Thông tin sản phẩm', shipping: 'Vận chuyển', status: 'Trạng thái hiển thị' };
export type ProductEditDraft = { name: string; categoryId: string; description: string; imageUrls: string[]; specificationText: string; isActive: boolean;
  shippingWeightGrams: string; shippingLengthCm: string; shippingWidthCm: string; shippingHeightCm: string;
  variants: { id: string; name: string; price: string; salePrice: string; stock: string }[] };
export type ProductSectionInput = { expectedUpdatedAt: string; name?: string; categoryId?: string; description?: string; imageUrls?: string[]; specificationText?: string; isActive?: boolean;
  shippingWeightGrams?: number; shippingLengthCm?: number; shippingWidthCm?: number; shippingHeightCm?: number;
  removedVariantIds?: string[]; variants?: { id: string | null; name?: string; price?: number; salePrice?: number | null; stock?: number }[] };
export function productEditDraft(product: ProductDetail): ProductEditDraft {
  const items = product.specifications.flatMap(group => group.items);
  const free = items.find(item => item.key === 'free_text' && typeof item.value === 'string');
  const specificationText = free ? String(free.value) : items.filter(item => item.value !== null && String(item.value).trim()).map(item => `${item.label}: ${typeof item.value === 'boolean' ? item.value ? 'Có' : 'Không' : item.value}${item.unit ? ` ${item.unit}` : ''}`).join('\n');
  return { name: product.name, categoryId: product.categoryId, description: product.description, imageUrls: product.imageUrls.length ? [...product.imageUrls] : product.imageUrl ? [product.imageUrl] : [''],
    specificationText, isActive: product.active, shippingWeightGrams: String(product.shippingWeightGrams ?? ''), shippingLengthCm: String(product.shippingLengthCm ?? ''), shippingWidthCm: String(product.shippingWidthCm ?? ''), shippingHeightCm: String(product.shippingHeightCm ?? ''),
    variants: product.variants.map(row => ({ id: row.id, name: row.name, price: String(row.price), salePrice: row.salePrice == null ? '' : String(row.salePrice), stock: String(row.stock) })) };
}
const integer = (value: string, min: number, max = Number.MAX_SAFE_INTEGER) => /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) >= min && Number(value) <= max;
export function validateProductSection(section: ProductEditSection, draft: ProductEditDraft, product: ProductDetail): Record<string, string> {
  const errors: Record<string, string> = {};
  if (section === 'basic') {
    if (!draft.name.trim() || draft.name.trim().length > 250) errors.name = 'Nhập tên sản phẩm, tối đa 250 ký tự.';
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(draft.categoryId) || /^0{8}-/.test(draft.categoryId)) errors.categoryId = 'Vui lòng chọn danh mục.';
  }
  if (section === 'description' && draft.description.length > 20000) errors.description = 'Mô tả tối đa 20.000 ký tự.';
  if (section === 'info' && draft.specificationText.length > 20000) errors.specificationText = 'Thông tin tối đa 20.000 ký tự.';
  if (section === 'images') {
    const urls = draft.imageUrls.map(url => url.trim());
    const valid = urls.every(value => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && value.length <= 2000; } catch { return false; } });
    if (!valid || urls.length < 1 || urls.length > 5 || new Set(urls).size !== urls.length) errors.imageUrls = 'Cần 1–5 ảnh hợp lệ, không trùng nhau.';
  }
  if (section === 'variants' || section === 'stock') {
    if (!draft.variants.length || draft.variants.length > 100 || new Set(draft.variants.map(v => v.id)).size !== draft.variants.length
      || draft.variants.some(v => !product.variants.some(row => row.id === v.id) && (section === 'stock' || !v.id.startsWith('new:')))
      || section === 'stock' && draft.variants.length !== product.variants.length) errors.variants = 'Cần 1–100 phân loại hợp lệ. Vui lòng kiểm tra danh sách.';
    if (section === 'variants' && product.variants.some(v => v.reserved > 0 && !draft.variants.some(row => row.id === v.id))) errors.variants = 'Không thể xóa phân loại đang giữ hàng cho đơn.';
    const names = new Set<string>(); let total = 0;
    draft.variants.forEach((row, index) => {
      const key = `variants.${index}.`;
      if (section === 'variants') {
        const name = row.name.trim();
        if (!name || name.length > 150 || /[\x00-\x1f\x7f]/.test(name)) errors[key + 'name'] = 'Nhập tên phân loại, tối đa 150 ký tự.';
        const normalized = name.normalize().replace(/\s+/g, ' ').toUpperCase();
        if (names.has(normalized)) errors.variants = 'Tên các phân loại không được trùng nhau.';
        names.add(normalized);
        if (!integer(row.price, 1)) errors[key + 'price'] = 'Giá bán phải là số nguyên dương (VNĐ).';
        if (row.salePrice.trim() && (!integer(row.salePrice, 1) || Number(row.salePrice) > Number(row.price))) errors[key + 'salePrice'] = 'Giá khuyến mãi phải dương và không vượt giá bán.';
        const existing = product.variants.find(v => v.id === row.id);
        if (!existing && !integer(row.stock, 0, 2147483647)) errors[key + 'stock'] = 'Tồn kho ban đầu phải là số nguyên không âm.';
        total += existing?.stock ?? (Number(row.stock) || 0);
      } else {
        const held = product.variants.find(v => v.id === row.id)?.reserved ?? 0;
        if (!integer(row.stock, held, 2147483647)) errors[key + 'stock'] = `Tồn kho phải là số nguyên, từ ${held} (đang giữ) trở lên.`;
        total += Number(row.stock) || 0;
      }
    });
    if (total > 2147483647) errors.variants = 'Tổng tồn kho vượt giới hạn cho phép.';
  }
  if (section === 'shipping') for (const key of ['shippingWeightGrams', 'shippingLengthCm', 'shippingWidthCm', 'shippingHeightCm'] as const) {
    const max = key === 'shippingWeightGrams' ? 50000 : 200;
    if (!integer(draft[key], 1, max)) errors[key] = `Nhập số nguyên từ 1 đến ${max.toLocaleString('vi-VN')}.`;
  }
  return errors;
}
export function buildProductSectionInput(section: ProductEditSection, draft: ProductEditDraft, product: ProductDetail): ProductSectionInput {
  const errors = validateProductSection(section, draft, product);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const version = { expectedUpdatedAt: product.updatedAt };
  switch (section) {
    case 'basic': return { ...version, name: draft.name.trim(), categoryId: draft.categoryId };
    case 'description': return { ...version, description: draft.description.trim() };
    case 'images': return { ...version, imageUrls: draft.imageUrls.map(url => url.trim()) };
    case 'info': return { ...version, specificationText: draft.specificationText.trim() };
    case 'status': return { ...version, isActive: draft.isActive };
    case 'shipping': return { ...version, shippingWeightGrams: Number(draft.shippingWeightGrams), shippingLengthCm: Number(draft.shippingLengthCm), shippingWidthCm: Number(draft.shippingWidthCm), shippingHeightCm: Number(draft.shippingHeightCm) };
    case 'stock': return { ...version, variants: draft.variants.map(row => ({ id: row.id, stock: Number(row.stock) })) };
    case 'variants': return { ...version, removedVariantIds: product.variants.filter(v => !draft.variants.some(row => row.id === v.id)).map(v => v.id),
      variants: draft.variants.map(row => ({ id: row.id.startsWith('new:') ? null : row.id, name: row.name.trim(), price: Number(row.price), salePrice: row.salePrice.trim() ? Number(row.salePrice) : null,
        ...(row.id.startsWith('new:') ? { stock: Number(row.stock) } : {}) })) };
  }
}
