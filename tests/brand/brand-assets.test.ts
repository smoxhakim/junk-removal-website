import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRAND_NAME } from '../../src/lib/site';
import { SITE_NAME } from '../../src/lib/seo';

const root = join(__dirname, '..', '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('brand assets', () => {
  it.each(['wordmark', 'mark', 'lockup'])('has %s in light and dark as outlined paths (no text, no font)', (name) => {
    for (const theme of ['light', 'dark']) {
      const svg = read(`public/brand/${name}-${theme}.svg`);
      expect(svg).toContain('<path');
      expect(svg).not.toMatch(/<text|font-family|<image|<script/);
    }
  });

  it('uses only DESIGN.md colours', () => {
    const allowed = ['#2356A0', '#A33B27', '#F4A27E', '#FFFFFF', '#93B4EC', '#E8836B', '#0D131B'];
    for (const name of ['wordmark', 'mark', 'lockup']) {
      for (const theme of ['light', 'dark']) {
        const colours = read(`public/brand/${name}-${theme}.svg`).match(/#[0-9A-Fa-f]{6}/g) ?? [];
        for (const colour of colours) expect(allowed).toContain(colour.toUpperCase());
      }
    }
  });

  it('has the favicon and app icons at the Next.js metadata paths', () => {
    for (const file of ['icon.svg', 'favicon.ico', 'apple-icon.png']) {
      const path = join(root, 'src/app', file);
      expect(existsSync(path), file).toBe(true);
      expect(statSync(path).size).toBeGreaterThan(200);
    }
    expect(read('src/app/icon.svg')).toContain('prefers-color-scheme:dark');
    // PNG signature, and an ICO header with three images.
    expect(readFileSync(join(root, 'src/app/apple-icon.png')).subarray(1, 4).toString()).toBe('PNG');
    expect(readFileSync(join(root, 'src/app/favicon.ico')).readUInt16LE(4)).toBe(3);
  });

  it('draws the Open Graph image from the lockup, not from a font or the database', () => {
    const source = read('src/app/opengraph-image.tsx');
    expect(source).toContain('lockup-light.svg');
    expect(source).not.toContain('getBusinessProfile');
  });
});

describe('brand name', () => {
  it('is one constant, used as the site name', () => {
    expect(BRAND_NAME).toBe('Junk Fleet');
    expect(SITE_NAME).toBe(BRAND_NAME);
  });
});
