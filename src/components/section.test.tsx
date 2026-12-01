import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Section } from './section';

const classes = (markup: string) => markup.match(/class="([^"]*)"/)?.[1].replaceAll('&amp;', '&').split(' ') ?? [];

describe('Section', () => {
  it('pads 48px, 64px from tablet up, and drops its top padding after another plain section', () => {
    const plain = classes(renderToStaticMarkup(<Section aria-label="x" />));
    expect(plain).toEqual(expect.arrayContaining(['py-2xl', 'md:py-3xl', 'plain-section', '[.plain-section+&]:pt-0']));
  });

  it('keeps a band at full padding and does not shorten the plain section after it', () => {
    const band = classes(renderToStaticMarkup(<Section band className="bg-surface" />));
    expect(band).toEqual(expect.arrayContaining(['py-2xl', 'md:py-3xl', 'bg-surface']));
    expect(band).not.toContain('plain-section');
    expect(band.some((name) => name.includes('pt-0'))).toBe(false);
  });

  it('lets a page override the padding', () => {
    const custom = classes(renderToStaticMarkup(<Section className="pb-lg md:pb-lg" />));
    expect(custom).toEqual(expect.arrayContaining(['pb-lg', 'md:pb-lg']));
  });
});
