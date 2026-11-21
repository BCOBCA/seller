import { describe, expect, it } from 'vitest';
import { mapStoreProfile, profileInput, storeImageInput, validateStoreProfile } from '../src/features/store-profile';
import type { StoreProfile } from '../src/features/store-profile';
import { SellerApi } from '../src/services/client';

export const profile: StoreProfile = {
  id: 's1', name: 'Cửa hàng An', slug: 'cua-hang-an', description: '', logoUrl: '', coverUrl: '',
  email: '', phone: '', website: '', provinces: null, status: 1, isVerified: false, verifiedAt: null,
  createdAt: '2026-11-13T01:00:00Z', updatedAt: '2026-11-13T01:00:00Z', followerCount: 0,
  categories: [], branches: [], verification: null,
  settings: { allowMessages: true, showEmail: false, showPhone: false, showBranches: false },
};

describe('seller store profile input', () => {
  it('saves a single image from the persisted profile without changing unrelated fields', () => {
    const input = storeImageInput(profile, 'coverUrl', '  https://example.test/new-cover.png  ');
    expect(input).toEqual({ ...profileInput(profile), coverUrl: 'https://example.test/new-cover.png' });
    expect(input.name).toBe(profile.name);
    expect(input.updatedAt).toBe(profile.updatedAt);
    expect(storeImageInput(profile, 'logoUrl', '').logoUrl).toBe('');
    expect(() => storeImageInput(profile, 'logoUrl', 'javascript:alert(1)')).toThrow();
    expect(() => storeImageInput(profile, 'coverUrl', 'https://example.test/' + 'x'.repeat(2000))).toThrow();
  });
  it('validates profile responses rather than casting external payloads', () => {
    expect(mapStoreProfile(profile)).toEqual(profile);
    expect(() => mapStoreProfile({ ...profile, settings: {} })).toThrow();
    expect(() => mapStoreProfile({ ...profile, branches: [{}] })).toThrow();
    expect(() => mapStoreProfile({ ...profile, updatedAt: 'bad date' })).toThrow();
  });
  it('builds an editable input without ownership, role, slug or verification fields', () => {
    const input = profileInput(profile);
    expect(input.updatedAt).toBe(profile.updatedAt);
    expect(input.mainBranch.address).toBe('');
    expect(input).not.toHaveProperty('id'); expect(input).not.toHaveProperty('isVerified');
    expect(input).not.toHaveProperty('slug'); expect(input).not.toHaveProperty('status');
    expect(validateStoreProfile(input)).toEqual({});
  });
  it('restores submitted verification metadata and rejects malformed document responses', () => {
    const verification = { id: 'application-id', legalName: 'Công ty An', taxCode: '0123456789', representativeName: 'Nguyễn An',
      status: 0, rejectionReason: null, updatedAt: profile.updatedAt, submittedAt: profile.createdAt,
      documents: [{ kind: 'license', fileName: 'license.pdf', contentType: 'application/pdf', size: 1234 }] };
    expect(mapStoreProfile({ ...profile, verification }).verification).toEqual(verification);
    expect(() => mapStoreProfile({ ...profile, verification: { ...verification, documents: [{ size: 'invalid' }] } })).toThrow();
    expect(() => mapStoreProfile({ ...profile, verification: { ...verification, submittedAt: 'invalid' } })).toThrow();
  });
  it('validates contacts, URL schemes, required branch address and field lengths', () => {
    const invalid = { ...profileInput(profile), name: ' ', email: 'bad-email', phone: 'abc',
      logoUrl: 'javascript:alert(1)', coverUrl: 'http://example.test/image.png', website: 'https://secret@example.test',
      description: 'x'.repeat(5001), mainBranch: { name: 'Main', phone: '', address: '' } };
    const errors = validateStoreProfile(invalid);
    for (const key of ['name', 'email', 'phone', 'logoUrl', 'coverUrl', 'website', 'description', 'address']) expect(errors[key]).toBeTruthy();
  });
});

describe('seller store profile transport', () => {
  it('posts an independent branch with the authenticated session and profile version', async () => {
    let sent: RequestInit | undefined;
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      if (url.endsWith('/login')) return new Response(JSON.stringify({ success: true, data: { accessToken: 'branch-test-token', user: { id: 'owner', fullName: 'Owner' } } }), { headers: { 'Content-Type': 'application/json' } });
      expect(url).toBe('http://localhost:5000/api/seller/stores/s1/branches'); sent = init;
      return new Response(JSON.stringify({ success: true, data: profile }), { headers: { 'Content-Type': 'application/json' } });
    });
    await api.login('owner@example.test', 'password');
    const input = { name: 'Kho', phone: '0901234567', address: '12 Test', provinceCode: '79', wardCode: '26734', updatedAt: profile.updatedAt };
    await api.post('/seller/stores/s1/branches', input);
    expect(sent?.method).toBe('POST');
    expect(sent?.headers).toMatchObject({ Authorization: 'Bearer branch-test-token' });
    expect(JSON.parse(String(sent?.body))).toEqual(input);
  });
  it('uses the current authenticated session for owner profile updates', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ success: true, data: url.endsWith('/login') ? { accessToken: 'test-token', user: { id: 'owner', fullName: 'An' } } : profile }), { headers: { 'Content-Type': 'application/json' } });
    });
    await api.login('owner@example.test', 'password');
    await api.put('/seller/stores/s1/profile', profileInput(profile));
    expect(calls[1].url).toBe('http://localhost:5000/api/seller/stores/s1/profile');
    expect(calls[1].init?.method).toBe('PUT');
    expect(calls[1].init?.headers).toMatchObject({ Authorization: 'Bearer test-token' });
    expect(JSON.parse(String(calls[1].init?.body))).not.toHaveProperty('isVerified');
  });
  it('uploads validated images as multipart without a fabricated boundary', async () => {
    let sent: RequestInit | undefined;
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      expect(url).toBe('http://localhost:5000/api/auth/profile-images'); sent = init;
      return new Response(JSON.stringify({ success: true, data: { url: 'https://example.test/image.png' } }), { headers: { 'Content-Type': 'application/json' } });
    });
    await expect(api.uploadStoreImage(new File(['test-image'], 'image.png', { type: 'image/png' }))).resolves.toBe('https://example.test/image.png');
    expect(sent?.body).toBeInstanceOf(FormData); expect(sent?.headers).not.toHaveProperty('Content-Type');
    await expect(api.uploadStoreImage(new File(['text'], 'file.txt', { type: 'text/plain' }))).rejects.toThrow();
    await expect(api.uploadStoreImage(new File([], 'empty.png', { type: 'image/png' }))).rejects.toThrow();
  });
});
