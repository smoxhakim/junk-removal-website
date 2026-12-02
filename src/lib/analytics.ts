// GA4 conversion events. Everything here is a no-op unless the GA4 script is on
// the page (NEXT_PUBLIC_GA4_MEASUREMENT_ID set at build time), so with no ID
// nothing is loaded and no request is made.
//
// No personal data in any parameter, ever: a lead event carries the service
// slug and the page path only (no name, phone, email, address, ZIP, free text
// or query string); a phone click carries where on the site it happened.

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params: Record<string, string>) => void;
  }
}

/** A GA4 measurement ID looks like "G-XXXXXXXXXX". Anything else counts as not set. */
export function parseMeasurementId(value: string | undefined): string | null {
  const id = value?.trim();
  return id && /^G-[A-Z0-9]{4,20}$/.test(id) ? id : null;
}

/** Where on the site a phone number was clicked. */
export type PhoneClickLocation = 'header' | 'hero' | 'call_bar' | 'footer' | 'contact' | 'closing_cta' | 'not_found' | 'page';

type EventParams = Record<string, string>;

/** Sends one GA4 event. Does nothing without GA4 on the page; never throws. */
export function trackEvent(name: string, params: EventParams): void {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') window.gtag('event', name, params);
  } catch {
    // analytics must never break the page
  }
}

/** A quote request the server accepted: GA4's recommended "generate_lead" event. */
export function trackLead(service: string | undefined): void {
  const params: EventParams = { page_path: window.location.pathname };
  if (service) params.service = service;
  trackEvent('generate_lead', params);
}

/** A click on a tel: link. */
export function trackPhoneClick(location: PhoneClickLocation): void {
  trackEvent('phone_click', { location, page_path: window.location.pathname });
}
