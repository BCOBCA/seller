import { describe, expect, it } from 'vitest';
import { buildVerificationForm, validateVerificationSubmission } from '../src/features/verification-documents';
import { SellerApi } from '../src/services/client';

const legal = { legalName: ' Công ty An ', taxCode: '0123456789', representativeName: ' Nguyễn An ' };
const files = () => Object.fromEntries(['license', 'identityFront', 'identityBack'].map(kind =>
  [kind, new File(['%PDF-1.7\nexample'], `${kind}.pdf`, { type: 'application/pdf' })]));

describe('verification submission', () => {
  it('requires legal details and exactly three supported nonempty documents', () => {
    expect(validateVerificationSubmission(legal, files())).toEqual({});
    const invalid = validateVerificationSubmission({ legalName: ' ', taxCode: 'bad', representativeName: '' }, {});
    for (const key of ['legalName', 'taxCode', 'representativeName', 'license', 'identityFront', 'identityBack']) expect(invalid[key]).toBeTruthy();
    expect(validateVerificationSubmission({ ...legal, taxCode: '0123456789-123' }, files())).toEqual({});
    expect(validateVerificationSubmission({ ...legal, legalName: 'x'.repeat(256) }, files()).legalName).toBeTruthy();
    expect(validateVerificationSubmission(legal, { ...files(), identityBack: new File(['bad'], 'fake.svg', { type: 'image/svg+xml' }) }).identityBack).toBeTruthy();
  });

  it('builds a trimmed multipart request with stable submission ID and profile version', () => {
    const selected = files();
    const form = buildVerificationForm('9520fdc1-b829-43b3-9fba-e799ff72cb36', '2026-11-14T01:00:00Z', legal, selected);
    expect(form.get('legalName')).toBe('Công ty An');
    expect(form.get('representativeName')).toBe('Nguyễn An');
    expect(form.get('submissionId')).toBe('9520fdc1-b829-43b3-9fba-e799ff72cb36');
    expect(form.get('updatedAt')).toBe('2026-11-14T01:00:00Z');
    for (const kind of ['license', 'identityFront', 'identityBack']) expect(form.get(kind)).toBeInstanceOf(File);
    expect(form.has('storeId')).toBe(false);
    expect(form.has('status')).toBe(false);
    expect(() => buildVerificationForm('id', 'date', legal, {})).toThrow();
  });

  it('sends multipart without overriding the browser boundary and returns server errors', async () => {
    let sent: RequestInit | undefined;
    const api = new SellerApi('http://localhost:5000/api', async (url, init) => {
      expect(url).toBe('http://localhost:5000/api/seller/stores/shop/verifications');
      sent = init;
      return new Response(JSON.stringify({ success: false, message: 'Hồ sơ đang được xét duyệt.' }), { status: 409, headers: { 'Content-Type': 'application/json' } });
    });
    const form = buildVerificationForm('id', 'date', legal, files());
    await expect(api.submitVerification('shop', form)).rejects.toMatchObject({ status: 409 });
    expect(sent?.body).toBe(form);
    expect(new Headers(sent?.headers).has('Content-Type')).toBe(false);
    expect(sent?.credentials).toBe('include');
  });
});
