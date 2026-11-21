export const verificationDocuments = [
  { id: 'license', label: 'Giấy phép kinh doanh', hint: 'Giấy đăng ký kinh doanh hoặc giấy phép hộ kinh doanh còn hiệu lực.' },
  { id: 'identityFront', label: 'CCCD người đại diện · Mặt trước', hint: 'Ảnh rõ mặt trước, đầy đủ thông tin và còn hiệu lực.' },
  { id: 'identityBack', label: 'CCCD người đại diện · Mặt sau', hint: 'Ảnh rõ mặt sau của cùng CCCD người đại diện.' },
] as const;
export type VerificationDocumentId = typeof verificationDocuments[number]['id'];
export type VerificationFiles = Partial<Record<VerificationDocumentId, File>>;
export type VerificationLegal = { legalName: string; taxCode: string; representativeName: string };
export const verificationFileAccept = '.jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf';

export function validateVerificationFile(file: { name: string; type: string; size: number }): string {
  if (file.name.length > 255 || /[\x00-\x1f\x7f/\\]/.test(file.name)) return 'Tên tệp không hợp lệ hoặc vượt quá 255 ký tự.';
  if (file.size <= 0) return 'Tệp trống. Vui lòng chọn tệp khác.';
  if (file.size > 10 * 1024 * 1024) return 'Mỗi tệp không được vượt quá 10 MB.';
  const extension = file.name.split('.').pop()?.toLowerCase();
  const types: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
  if (!extension || !types[extension] || file.type !== types[extension]) return 'Vui lòng chọn tệp JPG, JPEG, PNG hoặc PDF hợp lệ.';
  return '';
}

export function validateVerificationSubmission(legal: VerificationLegal, files: VerificationFiles): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!legal.legalName.trim() || legal.legalName.trim().length > 255) errors.legalName = 'Nhập tên pháp lý, tối đa 255 ký tự.';
  if (!/^[0-9]{10}(-?[0-9]{3})?$/.test(legal.taxCode.trim())) errors.taxCode = 'Nhập mã số thuế gồm 10 hoặc 13 chữ số.';
  if (!legal.representativeName.trim() || legal.representativeName.trim().length > 200) errors.representativeName = 'Nhập tên người đại diện, tối đa 200 ký tự.';
  for (const item of verificationDocuments) {
    const file = files[item.id];
    const error = file ? validateVerificationFile(file) : `Vui lòng chọn ${item.label.toLowerCase()}.`;
    if (error) errors[item.id] = error;
  }
  return errors;
}

export function buildVerificationForm(submissionId: string, updatedAt: string, legal: VerificationLegal, files: VerificationFiles): FormData {
  const errors = validateVerificationSubmission(legal, files);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const form = new FormData();
  form.append('submissionId', submissionId);
  form.append('updatedAt', updatedAt);
  for (const key of ['legalName', 'taxCode', 'representativeName'] as const) form.append(key, legal[key].trim());
  for (const item of verificationDocuments) form.append(item.id, files[item.id]!);
  return form;
}
