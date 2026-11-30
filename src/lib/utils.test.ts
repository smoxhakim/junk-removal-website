import { describe, expect, it } from 'vitest';
import tailwindConfig from '../../tailwind.config';
import { cn, FONT_SIZE_TOKENS, MAX_WIDTH_TOKENS, SHADOW_TOKENS, SPACING_TOKENS, TOUCH_SIZE_TOKENS } from './utils';

describe('cn', () => {
  it('keeps a custom font size next to a text colour', () => {
    expect(cn('text-body', 'text-text')).toBe('text-body text-text');
    expect(cn('text-label text-text-muted')).toBe('text-label text-text-muted');
  });

  it('lets a later custom size, spacing or shadow win', () => {
    expect(cn('text-body', 'text-h2')).toBe('text-h2');
    expect(cn('p-md', 'p-lg')).toBe('p-lg');
    expect(cn('shadow-float', 'shadow-none')).toBe('shadow-none');
    expect(cn('max-w-content', 'max-w-none')).toBe('max-w-none');
    expect(cn('min-h-touch', 'min-h-0')).toBe('min-h-0');
  });

  it('knows exactly the custom names defined in tailwind.config.ts', () => {
    expect(FONT_SIZE_TOKENS).toEqual(Object.keys(tailwindConfig.theme?.fontSize ?? {}));
    expect(SPACING_TOKENS).toEqual(Object.keys(tailwindConfig.theme?.extend?.spacing ?? {}));
    expect(SHADOW_TOKENS).toEqual(Object.keys(tailwindConfig.theme?.boxShadow ?? {}).filter((key) => key !== 'none'));
    expect(MAX_WIDTH_TOKENS).toEqual(Object.keys(tailwindConfig.theme?.extend?.maxWidth ?? {}));
    expect(TOUCH_SIZE_TOKENS).toEqual(Object.keys(tailwindConfig.theme?.extend?.minHeight ?? {}));
  });
});
