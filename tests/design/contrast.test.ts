import { describe, expect, it } from 'vitest';
import { brickOpacity, darkColors, lightColors } from './design-md';

// WCAG 2.x contrast for every colour pair the components put together, in both
// themes, computed from DESIGN.md. Text needs 4.5:1 (AA); borders, focus rings
// and other non-text marks need 3:1.

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** A brick line drawn at `alpha` over `background` (the worst spot for text on the texture). */
function blend(line: string, background: string, alpha: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(channel(line, i) * alpha + channel(background, i) * (1 - alpha)).toString(16).padStart(2, '0'))
    .join('')}`;
}

// [foreground, background, where it is used]
const TEXT_PAIRS: [string, string, string][] = [
  ['text', 'background', 'body text on the page'],
  ['text', 'surface', 'text in panels, header, footer'],
  ['text', 'surface-2', 'neutral badge'],
  ['text-muted', 'background', 'muted text on the page'],
  ['text-muted', 'surface', 'muted text in panels'],
  ['text-muted', 'surface-2', 'disabled controls, photo placeholder text'],
  ['primary', 'background', 'links on the page'],
  ['primary', 'surface', 'links in panels, secondary button label'],
  ['primary-hover', 'surface', 'link-button hover'],
  ['primary', 'primary-tint', 'secondary button hover, info alert title'],
  ['on-primary', 'primary', 'primary button'],
  ['on-primary', 'primary-hover', 'primary button hover'],
  ['text', 'primary-tint', 'info badge and alert body'],
  ['text', 'success-tint', 'success badge and alert body'],
  ['text', 'warning-tint', 'warning badge and alert body'],
  ['text', 'error-tint', 'error badge and alert body'],
  ['success', 'success-tint', 'success alert title'],
  ['warning', 'warning-tint', 'warning alert title'],
  ['error', 'error-tint', 'error alert title'],
  ['error', 'background', 'field error message'],
  ['error', 'surface', 'field error message in a panel'],
  ['accent', 'background', "wordmark's brick full stop"],
  ['accent', 'surface', "wordmark's brick full stop in header/footer"],
  ['on-ink-chip', 'ink-chip', 'Before/After photo label'],
];

const NON_TEXT_PAIRS: [string, string, string][] = [
  ['border', 'surface', 'input border'],
  ['border', 'background', 'input border on the page'],
  ['border', 'surface-2', 'dashed photo placeholder border'],
  ['focus', 'background', 'focus ring on the page'],
  ['focus', 'surface', 'focus ring in panels and the call bar'],
  ['primary', 'surface', 'secondary button border'],
];

const themes = [
  ['light', lightColors, brickOpacity.light],
  ['dark', darkColors, brickOpacity.dark],
] as const;

describe.each(themes)('%s theme contrast', (_theme, colors, opacity) => {
  const c = (name: string) => {
    const value = colors.get(name);
    if (!value) throw new Error(`DESIGN.md has no colour "${name}"`);
    return value;
  };

  it.each(TEXT_PAIRS)('%s on %s (%s) passes AA for text', (fg, bg) => {
    expect(ratio(c(fg), c(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(NON_TEXT_PAIRS)('%s against %s (%s) passes 3:1', (fg, bg) => {
    expect(ratio(c(fg), c(bg))).toBeGreaterThanOrEqual(3);
  });

  it.each(['text', 'text-muted', 'primary'])('%s stays AA over a brick line', (fg) => {
    const line = blend(c('brick-line'), c('background'), opacity);
    expect(ratio(c(fg), line)).toBeGreaterThanOrEqual(4.5);
  });
});
