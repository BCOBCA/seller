import { describe, expect, it } from 'vitest';
import { validateVerificationFile, verificationDocuments } from '../src/features/verification-documents';

describe('verification documents', () => {
  it('requires a license and two separate ID faces without address proof', () => {
    expect(verificationDocuments.map(item => item.id)).toEqual(['license', 'identityFront', 'identityBack']);
  });
  it.each([
    ['license.pdf', 'application/pdf'], ['front.JPG', 'image/jpeg'], ['back.png', 'image/png'],
  ])('accepts a supported file %s at the size limit', (name, type) => {
    expect(validateVerificationFile({ name, type, size: 10 * 1024 * 1024 })).toBe('');
  });
  it('rejects oversized, empty, unsupported and mismatched files', () => {
    for (const file of [
      { name: 'front.jpg', type: 'image/jpeg', size: 10 * 1024 * 1024 + 1 },
      { name: 'front.jpg', type: 'image/jpeg', size: 0 },
      { name: 'front.svg', type: 'image/svg+xml', size: 100 },
      { name: 'front.exe', type: 'image/jpeg', size: 100 },
      { name: 'front.png', type: 'application/pdf', size: 100 },
    ]) expect(validateVerificationFile(file)).not.toBe('');
  });
});
