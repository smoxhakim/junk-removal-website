import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PHOTO_PLACEHOLDER_TEXT, PhotoSlot } from './photo-slot';

describe('PhotoSlot', () => {
  it('shows the marked placeholder until a real photo exists', () => {
    const html = renderToStaticMarkup(<PhotoSlot ratio="4:5" hint="crew portrait · 4:5" />);
    expect(html).toContain('data-placeholder=""');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Photo placeholder: real photo from the owner"');
    expect(html).toContain(PHOTO_PLACEHOLDER_TEXT);
    expect(html).toContain('aspect-[4/5]');
    expect(html).not.toContain('<img');
  });

  it('uses 4:3 on phones and 3:2 on desktop for the hero', () => {
    expect(renderToStaticMarkup(<PhotoSlot ratio="hero" />)).toContain('aspect-[4/3] lg:aspect-[3/2]');
  });

  it('adds the solid Before/After label', () => {
    const html = renderToStaticMarkup(<PhotoSlot ratio="4:3" label="Before" />);
    expect(html).toMatch(/bg-ink-chip[^>]*>Before<\/span>/);
    // role="img" hides the chip from assistive technology, so the label must be in the name.
    expect(html).toContain('aria-label="Before photo placeholder: real photo from the owner"');
  });

  it('renders a real photo through next/image with its alt text', () => {
    const html = renderToStaticMarkup(
      <PhotoSlot ratio="4:3" src="/photos/fixture.jpg" alt="Crew loading a couch into the truck" sizes="100vw" label="After" />,
    );
    expect(html).toMatch(/<img[^>]*alt="Crew loading a couch into the truck"/);
    expect(html).toContain('sizes="100vw"');
    expect(html).not.toContain('data-placeholder');
    expect(html).toContain('>After</span>');
    expect(html).not.toContain('rel="preload"');
  });

  it('preloads only the photo marked preload (the hero)', () => {
    const html = renderToStaticMarkup(
      <PhotoSlot ratio="hero" src="/photos/fixture.jpg" alt="Crew beside the truck" sizes="100vw" preload />,
    );
    expect(html).toMatch(/<link rel="preload" as="image"[^>]*imageSizes="100vw"/);
  });
});
