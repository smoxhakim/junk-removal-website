import { describe, expect, it } from 'vitest';
import { isDemoAddress, isDemoBusiness, isDemoEmail, isDemoPhone } from './demo-data';

describe('demo data detection', () => {
  it.each(['617-555-0142', '(617) 555-0100', '+1 617 555 0199', '555-0142', '6175550142'])('treats %s as a demo phone', (phone) => {
    expect(isDemoPhone(phone)).toBe(true);
  });
  it.each(['617-555-0200', '617-555-1234', '617-867-5309', '', null, undefined])('does not treat %s as a demo phone', (phone) => {
    expect(isDemoPhone(phone)).toBe(false);
  });
  it.each(['hello@example.com', 'A@Example.COM', 'x@mail.example.org'])('treats %s as a demo email', (email) => {
    expect(isDemoEmail(email)).toBe(true);
  });
  it.each(['hello@getjunkfleet.com', 'a@notexample.com', 'a@example.com.au', null])('does not treat %s as a demo email', (email) => {
    expect(isDemoEmail(email)).toBe(false);
  });
  it('recognises the placeholder address and nothing else', () => {
    expect(isDemoAddress('123 Placeholder Street')).toBe(true);
    expect(isDemoAddress('12 Main Street')).toBe(false);
  });
  it('is true when any one field is demo data, false when none is', () => {
    expect(isDemoBusiness({ phone: '617-867-5309', email: 'a@b.co', address: '1 Main St' })).toBe(false);
    expect(isDemoBusiness({ phone: '617-867-5309', email: 'a@example.com', address: '1 Main St' })).toBe(true);
    expect(isDemoBusiness({ phone: '617-555-0142', email: 'a@b.co', address: '1 Main St' })).toBe(true);
    expect(isDemoBusiness({ phone: '617-867-5309', email: 'a@b.co', address: '123 Placeholder Street' })).toBe(true);
  });
});
