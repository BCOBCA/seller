export type BranchLocation = { id: string; name: string };

async function locations(path: string, province?: string): Promise<BranchLocation[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`https://provinces.open-api.vn/api/v2${path}`, { signal: controller.signal });
    if (!response.ok) throw new Error('Không tải được danh sách địa phương.');
    const data: unknown = await response.json();
    const source = province ? data as { code?: unknown; wards?: unknown } : null;
    if (source && Number(source.code) !== Number(province)) throw new Error('Danh sách địa phương không hợp lệ.');
    const values = source ? source.wards : data;
    if (!Array.isArray(values) || values.length > (province ? 5000 : 100)) throw new Error('Danh sách địa phương không hợp lệ.');
    return values.map(item => {
      if (!item || typeof item !== 'object' || !Number.isInteger(item.code) || item.code < 1 || item.code > (province ? 99999 : 99) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 150) throw new Error('Danh sách địa phương không hợp lệ.');
      return { id: String(item.code).padStart(province ? 5 : 2, '0'), name: item.name };
    });
  } finally { clearTimeout(timeout); }
}

export const branchProvinces = () => locations('/');
export const branchWards = (province: string) => {
  if (!/^\d{1,2}$/.test(province) || Number(province) < 1) return Promise.reject(new Error('Vui lòng chọn tỉnh/thành.'));
  return locations(`/p/${Number(province)}?depth=2`, province);
};
