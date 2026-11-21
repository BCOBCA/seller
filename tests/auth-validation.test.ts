import { describe, expect, it } from 'vitest';
import { splitRegistrationIdentifier, validateRegistration, validateRecoveryEmail } from '../src/features/auth-validation';

const registration = { name: 'Nguyễn An', email: 'an@example.test', phone: '', password: 'StrongPassword123!', confirm: 'StrongPassword123!' };

describe('seller registration', () => {
  it.each([
    ['  an@example.test  ', { email: 'an@example.test', phone: '' }],
    ['  0901234567  ', { email: '', phone: '0901234567' }],
    ['+84901234567', { email: '', phone: '+84901234567' }],
  ])('accepts and routes a single registration identifier: %s', (identifier, contact) => {
    expect(splitRegistrationIdentifier(identifier)).toEqual(contact);
    expect(validateRegistration({ ...registration, ...splitRegistrationIdentifier(identifier) })).toBeNull();
  });
  it.each(['', '   ', 'bad@email', 'abc', '123', '+1234567890123456'])('rejects an invalid single registration identifier: %s', identifier => {
    expect(validateRegistration({ ...registration, ...splitRegistrationIdentifier(identifier) })).toBeTruthy();
  });
  it('accepts valid registration by email or phone without granting a seller role', () => {
    expect(validateRegistration(registration)).toBeNull();
    expect(validateRegistration({ ...registration, email: '', phone: '0901234567' })).toBeNull();
  });
  it('requires a name and an email or phone', () => {
    expect(validateRegistration({ ...registration, name: ' ' })).toBeTruthy();
    expect(validateRegistration({ ...registration, email: '' })).toBeTruthy();
  });
  it.each(['short', 'lowercaseonly123', 'UPPERCASEONLY123', 'NoDigitsPassword', 'x'.repeat(129)])('rejects a password that does not match BE rules: %s', password => {
    expect(validateRegistration({ ...registration, password, confirm: password })).toBeTruthy();
  });
  it('rejects invalid contact information and mismatched confirmation', () => {
    expect(validateRegistration({ ...registration, email: 'bad email' })).toBeTruthy();
    expect(validateRegistration({ ...registration, phone: 'abc' })).toBeTruthy();
    expect(validateRegistration({ ...registration, confirm: 'DifferentPassword123' })).toBeTruthy();
  });
});

describe('password recovery', () => {
  it('requires a valid email and accepts whitespace around it', () => {
    expect(validateRecoveryEmail('')).toBeTruthy();
    expect(validateRecoveryEmail('not-an-email')).toBeTruthy();
    expect(validateRecoveryEmail('  an@example.test  ')).toBeNull();
  });
});
