import type { StoreBranchInput } from './store-profile';
import type { BranchLocation } from '../services/branch-locations';

export function normalizeBranchInput(input: StoreBranchInput): StoreBranchInput {
  let phone = input.phone.trim().replace(/[\s().-]/g, '');
  if (phone.startsWith('+84')) phone = `0${phone.slice(3)}`;
  else if (/^84\d{9,10}$/.test(phone)) phone = `0${phone.slice(2)}`;
  return { ...input, name: input.name.trim(), phone, address: input.address.trim(), provinceCode: input.provinceCode.trim(), wardCode: input.wardCode.trim() };
}

export function validateBranchInput(input: StoreBranchInput, provinces: BranchLocation[], wards: BranchLocation[]): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim() || input.name.trim().length > 200) errors.name = 'Nhập tên chi nhánh từ 1 đến 200 ký tự.';
  if (!/^0\d{9,10}$/.test(input.phone)) errors.phone = 'Nhập số điện thoại Việt Nam gồm 10–11 chữ số, bắt đầu bằng 0 hoặc +84.';
  if (!input.provinceCode || !provinces.some(value => value.id === input.provinceCode)) errors.provinceCode = 'Vui lòng chọn tỉnh/thành phố.';
  if (!input.wardCode || !wards.some(value => value.id === input.wardCode)) errors.wardCode = 'Vui lòng chọn phường/xã thuộc tỉnh/thành đã chọn.';
  if (!input.address.trim() || input.address.trim().length > 1000) errors.address = 'Nhập số nhà, tên đường hoặc thôn/ấp, tối đa 1.000 ký tự.';
  return errors;
}
