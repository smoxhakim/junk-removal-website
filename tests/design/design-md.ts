import { readFileSync } from 'node:fs';

// Reads the design tokens straight from DESIGN.md's front matter, so the token
// and contrast tests compare the code against the spec, not against a copy.

const designMd = readFileSync('DESIGN.md', 'utf8');
const frontMatter = designMd.split(/^---$/m)[1] ?? '';

function block(name: string): string {
  // Lines indented under a top-level key, up to the next top-level key.
  return frontMatter.split(new RegExp(`^${name}:$`, 'm'))[1]?.split(/^\S/m)[0] ?? '';
}

const colorEntries = [...block('colors').matchAll(/^\s{2}([a-z0-9-]+):\s*"(#[0-9A-Fa-f]{6})"/gm)].map(
  (m) => [m[1], m[2].toUpperCase()] as const,
);

/** Light tokens keyed by name, e.g. primary → #2356A0. */
export const lightColors = new Map(colorEntries.filter(([key]) => !key.startsWith('dark-')));

/** Dark tokens keyed by the same names as light (the "dark-" prefix removed). */
export const darkColors = new Map(
  colorEntries.filter(([key]) => key.startsWith('dark-')).map(([key, value]) => [key.slice('dark-'.length), value]),
);

function px(name: string): Record<string, string> {
  return Object.fromEntries([...block(name).matchAll(/^\s{2}([a-z0-9]+):\s*(\d+px)/gm)].map((m) => [m[1], m[2]]));
}

export const radii = px('rounded');
export const spacing = px('spacing');

const brick = block('components').split(/^\s{2}brick-background:$/m)[1] ?? '';
export const brickOpacity = {
  light: Number(brick.match(/^\s{4}opacity:\s*([\d.]+)/m)?.[1]),
  dark: Number(brick.match(/^\s{4}opacityDark:\s*([\d.]+)/m)?.[1]),
};

/** The one floating shadow from "## Elevation & Depth". */
export const floatShadow = designMd.match(/take one soft offset shadow: `([^`]+)`/)?.[1] ?? '';

export function hexToChannels(hex: string): string {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');
}
