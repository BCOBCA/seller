import type { ProductChoice } from './product-create';

const outlines: { pattern: RegExp; fields: string[] }[] = [
  { pattern: /thoi-trang|thời trang|giay-dep|giày dép/, fields: ['Chất liệu', 'Kiểu dáng / form', 'Xuất xứ', 'Hướng dẫn chọn size', 'Hướng dẫn giặt / bảo quản'] },
  { pattern: /dien-thoai|điện thoại|laptop|may-tinh|máy tính/, fields: ['Model', 'Chip / bộ xử lý', 'RAM', 'Dung lượng', 'Màn hình', 'Pin / sạc', 'Bảo hành'] },
  { pattern: /dien-tu|điện tử|am-thanh|âm thanh|gaming|may-anh|máy ảnh/, fields: ['Model', 'Tính năng', 'Kết nối / tương thích', 'Thông số chính', 'Phụ kiện đi kèm', 'Bảo hành'] },
  { pattern: /dien-gia-dung|gia dụng|thiet-bi|thiết bị|cong-cu|công cụ/, fields: ['Model', 'Công suất / điện áp', 'Dung tích / kích thước', 'Chất liệu', 'Hướng dẫn sử dụng', 'Bảo hành'] },
  { pattern: /thuc-pham|thực phẩm|do-uong|đồ uống/, fields: ['Thành phần', 'Khối lượng / dung tích', 'Xuất xứ', 'Hạn sử dụng', 'Hướng dẫn sử dụng / bảo quản'] },
  { pattern: /my-pham|mỹ phẩm|cham-soc|chăm sóc|suc-khoe|sức khỏe/, fields: ['Thành phần', 'Dung tích / quy cách', 'Xuất xứ', 'Hướng dẫn sử dụng', 'Hạn sử dụng / bảo quản'] },
  { pattern: /me-be|mẹ|thu-cung|thú cưng/, fields: ['Đối tượng / độ tuổi phù hợp', 'Chất liệu / thành phần', 'Quy cách', 'Xuất xứ', 'Hướng dẫn sử dụng / bảo quản'] },
  { pattern: /noi-that|nội thất|nha-cua|nhà cửa|dong-ho|đồng hồ|trang-suc|trang sức/, fields: ['Chất liệu', 'Kích thước', 'Xuất xứ', 'Hướng dẫn sử dụng / bảo quản', 'Bảo hành'] },
  { pattern: /sach|sách|van-phong-pham|văn phòng phẩm/, fields: ['Tác giả / nhà sản xuất', 'Nhà xuất bản / xuất xứ', 'Quy cách / kích thước', 'Năm sản xuất / xuất bản', 'Đặc điểm'] },
];
export function productSpecificationSuggestion(categoryId: string, categories: ProductChoice[]): string {
  const all = new Map(categories.map(c => [c.id, c])); const chain: string[] = []; const seen = new Set<string>(); let id: string | null = categoryId;
  while (id && !seen.has(id) && seen.size < 32) {
    seen.add(id); const category = all.get(id); if (!category) break;
    chain.push(`${category.slug ?? ''} ${category.name}`.toLocaleLowerCase('vi')); id = category.parentId;
  }
  const profile = chain.map(value => outlines.find(outline => outline.pattern.test(value))).find(Boolean);
  return (profile?.fields ?? ['Loại sản phẩm', 'Đặc điểm', 'Quy cách / kích thước', 'Xuất xứ', 'Hướng dẫn sử dụng / bảo quản']).map(label => `${label}: `).join('\n');
}
