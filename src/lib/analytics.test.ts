// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseMeasurementId, trackEvent, trackLead, trackPhoneClick } from './analytics';

afterEach(() => {
  delete window.gtag;
  window.history.replaceState({}, '', '/');
});

describe('parseMeasurementId', () => {
  it('accepts a GA4 id and treats anything else as not set', () => {
    expect(parseMeasurementId('G-TEST1234')).toBe('G-TEST1234');
    expect(parseMeasurementId(' G-TEST1234 ')).toBe('G-TEST1234');
    for (const bad of [undefined, '', '  ', 'UA-12345-1', 'G-', 'g-test1234', 'G-TEST1234"); alert(1);//']) expect(parseMeasurementId(bad)).toBeNull();
  });
});

describe('events', () => {
  it('do nothing, and never throw, when GA4 is not on the page', () => {
    expect(() => trackEvent('x', {})).not.toThrow();
    expect(() => trackLead('fixture-service')).not.toThrow();
    expect(() => trackPhoneClick('header')).not.toThrow();
  });

  it('send a lead with the service slug and the page path only, without the query string', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    window.history.replaceState({}, '', '/services/fixture-service?utm_source=fixture&email=person@example.com');
    trackLead('fixture-service');
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith('event', 'generate_lead', { page_path: '/services/fixture-service', service: 'fixture-service' });
  });

  it('send a lead without a service when none was chosen', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackLead(undefined);
    expect(gtag).toHaveBeenCalledWith('event', 'generate_lead', { page_path: '/' });
  });

  it('send a phone click with its location and the page path', () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackPhoneClick('call_bar');
    expect(gtag).toHaveBeenCalledWith('event', 'phone_click', { location: 'call_bar', page_path: '/' });
  });

  it('swallow an error from gtag', () => {
    window.gtag = () => {
      throw new Error('blocked');
    };
    expect(() => trackLead('x')).not.toThrow();
  });
});
