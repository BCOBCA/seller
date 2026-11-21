import type { Product } from './model';
import { mapProduct } from '../services/mappers';
import { ApiError } from '../services/client';

export type ProductVariantDetail = { id: string; name: string; sku: string; price: number; salePrice: number | null; stock: number; reserved: number; available: number; active: boolean };
export type SpecificationGroup = { name: string; items: { key: string; label: string; value: string | number | boolean | null; unit: string | null }[] };
export type ProductDetail = Product & { sku: string; description: string; imageUrls: string[]; variants: ProductVariantDetail[]; specifications: SpecificationGroup[];
  shippingWeightGrams: number | null; shippingLengthCm: number | null; shippingWidthCm: number | null; shippingHeightCm: number | null; createdAt: string; updatedAt: string; categoryId: string; supportsSectionUpdates: boolean };
const invalid = () => new ApiError('Dữ liệu chi tiết sản phẩm không hợp lệ.');
const record = (value: unknown): Record<string, unknown> => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid(); return value as Record<string, unknown>; };
const text = (value: unknown): string => { if (typeof value !== 'string') throw invalid(); return value; };
const numeric = (value: unknown): number => { if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw invalid(); return value; };
const integer = (value: unknown) => { const result = numeric(value); if (!Number.isSafeInteger(result)) throw invalid(); return result; };
const bool = (value: unknown) => { if (typeof value !== 'boolean') throw invalid(); return value; };
const array = (value: unknown): unknown[] => { if (!Array.isArray(value)) throw invalid(); return value; };
const date = (value: unknown) => { const result = text(value); if (!Number.isFinite(Date.parse(result))) throw invalid(); return result; };
export function validProductImage(value: string): boolean {
  try { const url = new URL(value, 'https://placeholder.invalid'); return /^(https?:\/\/|\/(?!\/))/.test(value) && ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password; } catch { return false; }
}
export function mapProductDetail(value: unknown): ProductDetail {
  const source = record(value);
  const product = mapProduct(source.product);
  const categoryId = source.categoryId == null ? '' : text(source.categoryId);
  const supportsSectionUpdates = source.supportsSectionUpdates === true;
  if (supportsSectionUpdates && !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(categoryId)) throw invalid();
  if (product.imageUrl && !validProductImage(product.imageUrl)) throw invalid();
  const nullableInteger = (value: unknown) => value == null ? null : integer(value);
  return { ...product, categoryId, supportsSectionUpdates, sku: text(source.sku), description: text(source.description),
    imageUrls: array(source.imageUrls).map(value => { const url = text(value); if (!validProductImage(url)) throw invalid(); return url; }),
    variants: array(source.variants).map(value => { const row = record(value); const price = numeric(row.price); const salePrice = row.salePrice == null ? null : numeric(row.salePrice);
      if (salePrice != null && salePrice > price) throw invalid();
      return { id: text(row.id), name: text(row.name), sku: text(row.sku), price, salePrice, stock: integer(row.stock), reserved: integer(row.reserved), available: integer(row.available), active: bool(row.active) }; }),
    specifications: array(source.specifications).map(value => { const group = record(value); return { name: text(group.name), items: array(group.items).map(value => {
      const row = record(value); const primitive = row.value;
      if (primitive !== null && typeof primitive !== 'string' && typeof primitive !== 'boolean' && (typeof primitive !== 'number' || !Number.isFinite(primitive))) throw invalid();
      return { key: text(row.key), label: text(row.label), value: primitive as string | number | boolean | null, unit: row.unit == null ? null : text(row.unit) };
    }) }; }),
    shippingWeightGrams: nullableInteger(source.shippingWeightGrams), shippingLengthCm: nullableInteger(source.shippingLengthCm), shippingWidthCm: nullableInteger(source.shippingWidthCm), shippingHeightCm: nullableInteger(source.shippingHeightCm),
    createdAt: date(source.createdAt), updatedAt: date(source.updatedAt) };
}
