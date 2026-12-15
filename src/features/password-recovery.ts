export type PasswordRecoveryState = {
  step: 'email' | 'code' | 'password' | 'done'; email: string; challengeId: string; expiresAt: string; busy: boolean; error: string;
};
type Post = (path: string, input: unknown) => Promise<unknown>;
const initial = (): PasswordRecoveryState => ({ step: 'email', email: '', challengeId: '', expiresAt: '', busy: false, error: '' });
const invalidResponse = () => new Error('Phản hồi không hợp lệ. Vui lòng thử lại.');

export class PasswordRecoveryFlow {
  state = initial();
  private resetToken = '';
  private generation = 0;
  constructor(private readonly post: Post, private readonly changed: (state: PasswordRecoveryState) => void) {}
  private update(patch: Partial<PasswordRecoveryState>) { this.state = { ...this.state, ...patch }; this.changed(this.state); }
  private async perform<T>(operation: () => Promise<T>, accept: (result: T) => Partial<PasswordRecoveryState>): Promise<boolean> {
    if (this.state.busy) return false;
    const run = this.generation;
    this.update({ busy: true, error: '' });
    try {
      const result = await operation();
      if (run !== this.generation) return false;
      this.update({ ...accept(result), busy: false }); return true;
    } catch (error) {
      if (run === this.generation) this.update({ busy: false, error: error instanceof Error ? error.message : 'Không thể xử lý yêu cầu. Vui lòng thử lại.' });
      return false;
    }
  }
  async requestCode(value: string): Promise<boolean> {
    if (this.state.busy || !['email','code'].includes(this.state.step)) return false;
    const email = value.trim().toLowerCase();
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.update({ error: 'Nhập email đăng nhập hợp lệ.' }); return false; }
    return this.perform(() => this.post('/auth/forgot-password', { email, useCode: true }), result => {
      const data = result as { challengeId?: unknown; expiresAt?: unknown } | null;
      if (!data || typeof data.challengeId !== 'string' || !/^[0-9a-f-]{36}$/i.test(data.challengeId) || typeof data.expiresAt !== 'string' || !(Date.parse(data.expiresAt) > Date.now())) throw invalidResponse();
      this.resetToken = '';
      return { step: 'code', email, challengeId: data.challengeId, expiresAt: data.expiresAt };
    });
  }
  async verifyCode(code: string): Promise<boolean> {
    if (this.state.step !== 'code' || this.state.busy) return false;
    if (!/^[0-9]{6}$/.test(code.trim())) { this.update({ error: 'Nhập mã xác minh gồm 6 chữ số.' }); return false; }
    return this.perform(() => this.post('/auth/password-reset/verify-code', { email: this.state.email, challengeId: this.state.challengeId, code: code.trim() }), result => {
      const data = result as { resetToken?: unknown } | null;
      if (!data || typeof data.resetToken !== 'string' || !/^[0-9a-f]{64}$/i.test(data.resetToken)) throw invalidResponse();
      this.resetToken = data.resetToken;
      return { step: 'password' };
    });
  }
  async complete(newPassword: string, confirmPassword: string): Promise<boolean> {
    if (this.state.step !== 'password' || this.state.busy || !this.resetToken) return false;
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{12,128}$/.test(newPassword)) { this.update({ error: 'Mật khẩu cần 12–128 ký tự, có chữ hoa, chữ thường và số.' }); return false; }
    if (newPassword !== confirmPassword) { this.update({ error: 'Mật khẩu xác nhận không khớp.' }); return false; }
    return this.perform(() => this.post('/auth/password-reset/complete', { token: this.resetToken, newPassword, confirmPassword }), () => {
      this.resetToken = ''; return { step: 'done', challengeId: '', expiresAt: '' };
    });
  }
  restart() { this.generation++; this.resetToken = ''; this.state = initial(); this.changed(this.state); }
  dispose() { this.generation++; this.resetToken = ''; this.state = initial(); }
}
