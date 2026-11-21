type Registration = { name: string; email: string; phone: string; password: string; confirm: string };
const emailValid = (value: string) => value.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function splitRegistrationIdentifier(identifier: string): { email: string; phone: string } {
  const value = identifier.trim();
  return value.includes('@') ? { email: value, phone: '' } : { email: '', phone: value };
}

export function validateRecoveryEmail(value: string): string | null {
  return emailValid(value.trim()) ? null : 'Vui lòng nhập địa chỉ email hợp lệ.';
}

export function validateRegistration(input: Registration): string | null {
  const name = input.name.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  if (!name || name.length > 150) return 'Họ tên cần từ 1 đến 150 ký tự.';
  if (!email && !phone) return 'Nhập email hoặc số điện thoại để đăng ký.';
  if (email && !emailValid(email)) return 'Địa chỉ email không hợp lệ.';
  if (phone && !/^\+?[0-9]{9,15}$/.test(phone)) return 'Số điện thoại cần từ 9 đến 15 chữ số, có thể bắt đầu bằng +.';
  if (input.password.length < 12 || input.password.length > 128 || !/[A-Z]/.test(input.password) || !/[a-z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    return 'Mật khẩu cần 12–128 ký tự, có chữ hoa, chữ thường và số.';
  }
  if (input.password !== input.confirm) return 'Mật khẩu xác nhận chưa khớp.';
  return null;
}
