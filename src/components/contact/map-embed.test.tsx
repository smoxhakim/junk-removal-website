import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { mapsEmbedUrl } from '@/lib/maps';
import { MapEmbed, MapView } from './map-embed';
import { MapPanel } from './map-panel';

// A fictional address.
const address = { street: '1 Fixture Way', locality: 'Boston, MA 02108' };
const html = (node: React.ReactElement) => renderToStaticMarkup(node);

// Anything that would make the browser contact another host while the page loads.
const requestsAnything = /<(iframe|img|script|link|video|audio|source|embed|object)\b|\bsrc=|\bsrcset=|url\(/i;

describe('the map before the visitor clicks Show map', () => {
  it('is a static panel with the address and a Show map button, and nothing that loads from another host', () => {
    const markup = html(<MapEmbed address={address} embedSrc={mapsEmbedUrl(address)} />);
    expect(markup).toMatch(/<button type="button"[^>]*>Show map<\/button>/);
    expect(markup).toContain('1 Fixture Way');
    expect(markup).toContain('Boston, MA 02108');
    expect(markup).not.toMatch(requestsAnything);
    expect(markup).not.toContain('google');
    expect(markup).not.toContain('output=embed');
  });

  it('the whole map block loads nothing; only the Open in Maps link points at Google, in a new tab', () => {
    const markup = html(<MapPanel address={address} />);
    expect(markup).not.toMatch(requestsAnything);
    expect(markup).not.toContain('output=embed');
    const links = [...markup.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
    expect(links).toHaveLength(1);
    expect(links[0]).toContain('href="https://www.google.com/maps/search/?api=1&amp;query=1%20Fixture%20Way%2C%20Boston%2C%20MA%2002108"');
    expect(links[0]).toContain('target="_blank"');
    expect(links[0]).toContain('rel="noopener noreferrer"');
    expect(markup).toContain('Open in Maps');
    expect(markup).toContain('<h2 id="map-heading"');
  });

  it('keeps the 48px target on the button and the link', () => {
    const markup = html(<MapPanel address={address} />);
    expect(markup).toMatch(/<button[^>]*class="[^"]*min-h-touch/);
    expect(markup).toMatch(/<a[^>]*class="[^"]*min-h-touch/);
  });
});

describe('the map after Show map is clicked', () => {
  it('replaces the panel with a titled Google Maps embed in the same box, with no button left', () => {
    const src = mapsEmbedUrl(address);
    const before = html(<MapView address={address} embedSrc={src} loaded={false} onShow={() => {}} />);
    const after = html(<MapView address={address} embedSrc={src} loaded onShow={() => {}} />);
    expect(after).toMatch(/<iframe[^>]*src="https:\/\/www\.google\.com\/maps\?q=1%20Fixture%20Way%2C%20Boston%2C%20MA%2002108&amp;output=embed"/);
    expect(after).toContain('title="Map showing 1 Fixture Way, Boston, MA 02108"');
    expect(after).not.toContain('<button');
    const box = (markup: string) => markup.match(/^<div class="([^"]+)"/)?.[1];
    expect(box(after)).toBe(box(before));
    expect(box(before)).toContain('aspect-[4/3]');
  });
});
