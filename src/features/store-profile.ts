export type StoreCategory = { id: string; name: string };
export type StoreVisibility = { allowMessages: boolean; showPhone: boolean; showEmail: boolean; showBranches: boolean };
export type StoreBranch = { id: string; name: string; phone: string; address: string; provinceCode: string; wardCode: string; isMain: boolean; isActive: boolean; latitude: number | null; longitude: number | null; provinceName?: string; wardName?: string; isPickup?: boolean; isReturn?: boolean };
export type StoreBranchInput = Pick<StoreBranch, 'name' | 'phone' | 'address' | 'provinceCode' | 'wardCode'> & { setAsPickup?: boolean; setAsReturn?: boolean };
export type StoreProfile = {
  id: string; name: string; slug: string; description: string; logoUrl: string; coverUrl: string;
  email: string; phone: string; website: string; provinces: string | null; status: number;
  isVerified: boolean; verifiedAt: string | null; createdAt: string; updatedAt: string; followerCount: number;
  categories: StoreCategory[]; branches: StoreBranch[]; settings: StoreVisibility;
  verification: { legalName: string; taxCode: string; representativeName: string; status: number; rejectionReason: string | null; updatedAt: string;
    id?: string; submittedAt?: string | null; documents?: { kind: string; fileName: string; contentType: string; size: number }[] } | null;
};
export type StoreProfileInput = Pick<StoreProfile, 'name' | 'description' | 'logoUrl' | 'coverUrl' | 'email' | 'phone' | 'website' | 'settings' | 'updatedAt'> & {
  provinces: string; categoryIds: string[]; mainBranch: { name: string; phone: string; address: string };
};

export function profileInput(profile: StoreProfile): StoreProfileInput {
  const main = profile.branches.find(branch => branch.isMain);
  return { name: profile.name, description: profile.description, logoUrl: profile.logoUrl, coverUrl: profile.coverUrl,
    email: profile.email, phone: profile.phone, website: profile.website, provinces: profile.provinces ?? '',
    categoryIds: profile.categories.map(category => category.id), settings: { ...profile.settings }, updatedAt: profile.updatedAt,
    mainBranch: { name: main?.name ?? '', phone: main?.phone ?? '', address: main?.address ?? '' } };
}

export function safeProfileUrl(value: string): boolean {
  if (!value.trim()) return true;
  try { const url = new URL(value.trim()); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password; } catch { return false; }
}

export function storeImageInput(profile: StoreProfile, kind: 'logoUrl' | 'coverUrl', value: string): StoreProfileInput {
  const url = value.trim();
  if (!safeProfileUrl(url) || url.length > 2000) throw new Error('Dùng đường dẫn ảnh HTTPS hợp lệ, tối đa 2.000 ký tự.');
  return { ...profileInput(profile), [kind]: url };
}

export function validateStoreProfile(input: StoreProfileInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim() || input.name.trim().length > 200) errors.name = 'Tên cửa hàng cần từ 1 đến 200 ký tự.';
  if (input.description.length > 5000) errors.description = 'Mô tả tối đa 5.000 ký tự.';
  if (input.email.trim() && (input.email.trim().length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))) errors.email = 'Nhập email hợp lệ.';
  for (const [key, value] of [['phone', input.phone], ['branchPhone', input.mainBranch.phone]]) if (value.trim() && !/^\+?[0-9]{9,15}$/.test(value.trim())) errors[key] = 'Số điện thoại cần 9–15 chữ số, có thể bắt đầu bằng +.';
  for (const key of ['logoUrl', 'coverUrl', 'website'] as const) if (!safeProfileUrl(input[key]) || input[key].trim().length > (key === 'website' ? 255 : 2000)) errors[key] = 'Dùng đường dẫn HTTPS hợp lệ, không chứa thông tin đăng nhập.';
  if (input.mainBranch.name.length > 200) errors.branchName = 'Tên chi nhánh tối đa 200 ký tự.';
  if (input.mainBranch.address.length > 1000 || ((input.mainBranch.name.trim() || input.mainBranch.phone.trim()) && !input.mainBranch.address.trim())) errors.address = 'Nhập địa chỉ đầy đủ, tối đa 1.000 ký tự.';
  return errors;
}

const invalid = () => new Error('Thông tin cửa hàng từ máy chủ không hợp lệ.');
const obj = (value: unknown): Record<string, unknown> => { if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid(); return value as Record<string, unknown>; };
const str = (value: unknown): string => { if (typeof value !== 'string') throw invalid(); return value; };
const bool = (value: unknown): boolean => { if (typeof value !== 'boolean') throw invalid(); return value; };
const num = (value: unknown): number => { if (typeof value !== 'number' || !Number.isFinite(value)) throw invalid(); return value; };
const date = (value: unknown): string => { const text = str(value); if (!Number.isFinite(Date.parse(text))) throw invalid(); return text; };
const list = (value: unknown): unknown[] => { if (!Array.isArray(value)) throw invalid(); return value; };

export function mapStoreCategories(value: unknown): StoreCategory[] {
  return list(value).map(item => { const category = obj(item); return { id: str(category.id), name: str(category.name) }; });
}
export function mapStoreProfile(value: unknown): StoreProfile {
  const p = obj(value); const settings = obj(p.settings); const v = p.verification === null ? null : obj(p.verification);
  return { id: str(p.id), name: str(p.name), slug: str(p.slug), description: str(p.description),
    logoUrl: str(p.logoUrl), coverUrl: str(p.coverUrl), email: str(p.email), phone: str(p.phone), website: str(p.website),
    provinces: p.provinces === null ? null : str(p.provinces), status: num(p.status), isVerified: bool(p.isVerified),
    verifiedAt: p.verifiedAt === null ? null : date(p.verifiedAt), createdAt: date(p.createdAt), updatedAt: date(p.updatedAt), followerCount: num(p.followerCount),
    categories: mapStoreCategories(p.categories), branches: list(p.branches).map(item => { const b = obj(item); return { id: str(b.id), name: str(b.name), phone: str(b.phone), address: str(b.address), provinceCode: str(b.provinceCode), wardCode: str(b.wardCode), isMain: bool(b.isMain), isActive: bool(b.isActive), provinceName: b.provinceName === undefined ? '' : str(b.provinceName), wardName: b.wardName === undefined ? '' : str(b.wardName), isPickup: b.isPickup === undefined ? false : bool(b.isPickup), isReturn: b.isReturn === undefined ? false : bool(b.isReturn), latitude: b.latitude === null ? null : num(b.latitude), longitude: b.longitude === null ? null : num(b.longitude) }; }),
    settings: { allowMessages: bool(settings.allowMessages), showPhone: bool(settings.showPhone), showEmail: bool(settings.showEmail), showBranches: bool(settings.showBranches) },
    verification: v && { legalName: str(v.legalName), taxCode: str(v.taxCode), representativeName: str(v.representativeName), status: num(v.status), rejectionReason: v.rejectionReason === null ? null : str(v.rejectionReason), updatedAt: date(v.updatedAt),
      ...(v.id === undefined ? {} : { id: str(v.id) }),
      ...(v.submittedAt === undefined ? {} : { submittedAt: v.submittedAt === null ? null : date(v.submittedAt) }),
      ...(v.documents === undefined || v.documents === null ? {} : { documents: list(v.documents).map(item => { const d = obj(item); return { kind: str(d.kind), fileName: str(d.fileName), contentType: str(d.contentType), size: num(d.size) }; }) }) } };
}
