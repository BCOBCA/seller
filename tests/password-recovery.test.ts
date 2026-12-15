import { expect, it, vi } from 'vitest';
import { PasswordRecoveryFlow } from '../src/features/password-recovery';

const challenge = () => ({ challengeId: '11111111-1111-4111-8111-111111111111', expiresAt: new Date(Date.now() + 600000).toISOString() });
const token = 'A'.repeat(64);
const password = 'NewPassword123!';
it('requires email, code verification and matching passwords in order', async () => {
  const post = vi.fn().mockResolvedValueOnce(challenge()).mockResolvedValueOnce({ resetToken: token }).mockResolvedValueOnce({});
  const flow = new PasswordRecoveryFlow(post, vi.fn());
  expect(await flow.requestCode('  BUYER@example.test  ')).toBe(true);
  expect(flow.state).toMatchObject({ step: 'code', email: 'buyer@example.test' });
  expect(await flow.verifyCode('123456')).toBe(true);
  expect(flow.state.step).toBe('password');
  expect(JSON.stringify(flow.state)).not.toContain(token);
  expect(await flow.complete(password, password)).toBe(true);
  expect(flow.state.step).toBe('done');
  expect(post.mock.calls).toEqual([
    ['/auth/forgot-password', { email: 'buyer@example.test', useCode: true }],
    ['/auth/password-reset/verify-code', { email: 'buyer@example.test', challengeId: challenge().challengeId, code: '123456' }],
    ['/auth/password-reset/complete', { token, newPassword: password, confirmPassword: password }],
  ]);
});
it('rejects invalid email and never advances for an unregistered email or failed mail', async () => {
  const post = vi.fn().mockRejectedValue(new Error('Email chưa được đăng ký'));
  const flow = new PasswordRecoveryFlow(post, vi.fn());
  await flow.requestCode('invalid'); expect(post).not.toHaveBeenCalled();
  expect(await flow.requestCode('missing@example.test')).toBe(false);
  expect(flow.state).toMatchObject({ step: 'email', busy: false, error: 'Email chưa được đăng ký' });
});
it('keeps the code step on wrong/expired codes and allows retry', async () => {
  const post = vi.fn().mockResolvedValueOnce(challenge()).mockRejectedValueOnce(new Error('Mã không đúng')).mockResolvedValueOnce({ resetToken: token });
  const flow = new PasswordRecoveryFlow(post, vi.fn());
  await flow.requestCode('buyer@example.test');
  await flow.verifyCode('abc'); expect(post).toHaveBeenCalledTimes(1);
  expect(await flow.verifyCode('000000')).toBe(false); expect(flow.state.step).toBe('code');
  expect(await flow.verifyCode('123456')).toBe(true); expect(flow.state.step).toBe('password');
});
it('refuses skipped steps, weak passwords and mismatched confirmation without sending them', async () => {
  const post = vi.fn().mockResolvedValueOnce(challenge()).mockResolvedValueOnce({ resetToken: token });
  const flow = new PasswordRecoveryFlow(post, vi.fn());
  await flow.verifyCode('123456'); await flow.complete(password,password); expect(post).not.toHaveBeenCalled();
  await flow.requestCode('buyer@example.test'); await flow.verifyCode('123456');
  await flow.complete('short','short'); await flow.complete(password,'DifferentPassword123!');
  expect(post).toHaveBeenCalledTimes(2); expect(flow.state.step).toBe('password');
});
it('prevents duplicate submission and discards replies after leaving the flow', async () => {
  let finish!: (value: unknown) => void;
  const post = vi.fn(() => new Promise(resolve => { finish = resolve; })); const changed = vi.fn();
  const flow = new PasswordRecoveryFlow(post,changed);
  const pending = flow.requestCode('buyer@example.test');
  await flow.requestCode('buyer@example.test'); expect(post).toHaveBeenCalledOnce();
  flow.dispose(); changed.mockClear(); finish(challenge());
  await pending; expect(changed).not.toHaveBeenCalled(); expect(flow.state.step).toBe('email');
});
it('rejects malformed challenge/grant responses and clears the grant when restarting', async () => {
  const post = vi.fn().mockResolvedValueOnce({}).mockResolvedValueOnce(challenge()).mockResolvedValueOnce({resetToken:'bad'}).mockResolvedValueOnce({resetToken:token});
  const flow = new PasswordRecoveryFlow(post,vi.fn());
  expect(await flow.requestCode('buyer@example.test')).toBe(false); expect(flow.state.step).toBe('email');
  await flow.requestCode('buyer@example.test'); expect(await flow.verifyCode('123456')).toBe(false);
  await flow.verifyCode('123456'); flow.restart();
  expect(flow.state.step).toBe('email'); expect(await flow.complete(password,password)).toBe(false); expect(post).toHaveBeenCalledTimes(4);
});
