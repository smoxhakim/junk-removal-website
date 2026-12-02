'use client';

import { useEffect } from 'react';
import { trackPhoneClick, type PhoneClickLocation } from '@/lib/analytics';

const NAMED: PhoneClickLocation[] = ['hero', 'call_bar', 'contact', 'closing_cta', 'not_found'];

/**
 * Where a clicked tel: link sits: the nearest `data-track-location` ancestor
 * (hero, call_bar, contact, closing_cta, not_found), else the header or footer
 * landmark, else "page".
 */
export function phoneClickLocation(link: Element): PhoneClickLocation {
  const named = link.closest('[data-track-location]')?.getAttribute('data-track-location');
  if (named && (NAMED as string[]).includes(named)) return named as PhoneClickLocation;
  if (link.closest('header')) return 'header';
  if (link.closest('footer')) return 'footer';
  return 'page';
}

/** One document-level listener that reports every click on a tel: link, so no link needs its own handler. */
export function PhoneClickTracker() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="tel:"]') : null;
      if (link) trackPhoneClick(phoneClickLocation(link));
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
