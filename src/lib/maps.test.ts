import { describe, expect, it } from 'vitest';
import { mapsEmbedUrl, mapsOpenUrl, mapsQuery } from './maps';

// A fictional address.
const address = { street: '1 Fixture Way #2', locality: 'Boston, MA 02108' };

describe('maps links', () => {
  it('searches for the whole address', () => {
    expect(mapsQuery(address)).toBe('1 Fixture Way #2, Boston, MA 02108');
  });

  it('encodes the address in the embed and open URLs, so it cannot add parameters', () => {
    const tricky = { street: '1 A&B Way?x=1#frag', locality: 'Boston, MA 02108' };
    const embed = new URL(mapsEmbedUrl(tricky));
    expect(embed.origin + embed.pathname).toBe('https://www.google.com/maps');
    expect([...embed.searchParams.keys()]).toEqual(['q', 'output']);
    expect(embed.searchParams.get('q')).toBe('1 A&B Way?x=1#frag, Boston, MA 02108');
    expect(embed.searchParams.get('output')).toBe('embed');

    const open = new URL(mapsOpenUrl(tricky));
    expect(open.origin + open.pathname).toBe('https://www.google.com/maps/search/');
    expect([...open.searchParams.keys()]).toEqual(['api', 'query']);
    expect(open.searchParams.get('query')).toBe('1 A&B Way?x=1#frag, Boston, MA 02108');
  });
});
