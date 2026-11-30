import { readFileSync } from 'node:fs';
import postcss, { type AtRule, type Declaration, type Node, type Rule } from 'postcss';
import { describe, expect, it } from 'vitest';
import tailwindConfig from '../../tailwind.config';
import { COLOR_TOKENS } from '../../src/app/dev/design-system/color-tokens';
import { brickOpacity, darkColors, floatShadow, hexToChannels, lightColors, radii, spacing } from './design-md';

// DESIGN.md is the spec: these tests fail when globals.css or tailwind.config.ts
// drift from it, or when the two files stop matching each other.

const css = postcss.parse(readFileSync('src/app/globals.css', 'utf8'));

function isAtRule(node: Node | undefined): node is AtRule {
  return node?.type === 'atrule';
}

/** Every enclosing node up to (not including) the stylesheet root. */
function ancestors(node: Node): Node[] {
  const list: Node[] = [];
  for (let parent = node.parent as Node | undefined; parent && parent.type !== 'root'; parent = parent.parent as Node | undefined) {
    list.push(parent);
  }
  return list;
}

function insideAtRule(node: Node, name: string, params: string): boolean {
  return ancestors(node).some((parent) => isAtRule(parent) && parent.name === name && parent.params.includes(params));
}

function findRule(selectors: string[], inDarkMedia: boolean): Rule {
  let found: Rule | undefined;
  css.walkRules((rule) => {
    const inMedia = insideAtRule(rule, 'media', 'prefers-color-scheme: dark');
    if (inMedia === inDarkMedia && JSON.stringify(rule.selectors) === JSON.stringify(selectors)) found = rule;
  });
  if (!found) throw new Error(`globals.css has no rule for ${selectors.join(', ')}`);
  return found;
}

function customProperties(rule: Rule): Map<string, string> {
  return new Map(
    rule.nodes
      .filter((node): node is Declaration => node.type === 'decl' && node.prop.startsWith('--'))
      .map((decl) => [decl.prop.slice(2), decl.value]),
  );
}

const blocks = {
  light: customProperties(findRule([':root', "[data-theme='light']"], false)),
  'dark (OS setting)': customProperties(findRule([':root'], true)),
  'dark (data-theme)': customProperties(findRule(["[data-theme='dark']"], false)),
};

function tailwindVariables(value: unknown): string[] {
  if (typeof value === 'string') return [...value.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]);
  if (value && typeof value === 'object') return Object.values(value).flatMap(tailwindVariables);
  return [];
}

describe('design tokens', () => {
  it('reads 22 light and 22 dark colours from DESIGN.md', () => {
    expect(lightColors.size).toBe(22);
    expect([...darkColors.keys()].sort()).toEqual([...lightColors.keys()].sort());
  });

  it('declares every light colour in globals.css exactly as DESIGN.md', () => {
    for (const [name, hex] of lightColors) expect(blocks.light.get(name), name).toBe(hexToChannels(hex));
  });

  it('declares every dark colour in both dark blocks exactly as DESIGN.md', () => {
    for (const [name, hex] of darkColors) {
      expect(blocks['dark (OS setting)'].get(name), name).toBe(hexToChannels(hex));
      expect(blocks['dark (data-theme)'].get(name), name).toBe(hexToChannels(hex));
    }
  });

  it('declares no colour that DESIGN.md does not define', () => {
    for (const [label, block] of Object.entries(blocks)) {
      const extra = [...block.keys()].filter((name) => !lightColors.has(name) && name !== 'brick-opacity');
      expect(extra, label).toEqual([]);
    }
  });

  it('uses the default brick strength per theme', () => {
    expect(Number(blocks.light.get('brick-opacity'))).toBe(brickOpacity.light);
    expect(Number(blocks['dark (OS setting)'].get('brick-opacity'))).toBe(brickOpacity.dark);
    expect(Number(blocks['dark (data-theme)'].get('brick-opacity'))).toBe(brickOpacity.dark);
  });

  it('maps every Tailwind colour to a declared variable, and every DESIGN.md colour to Tailwind', () => {
    const used = new Set(tailwindVariables(tailwindConfig.theme?.colors));
    for (const name of used) {
      for (const [label, block] of Object.entries(blocks)) expect(block.has(name), `${name} in ${label}`).toBe(true);
    }
    expect([...lightColors.keys()].filter((name) => !used.has(name))).toEqual([]);
  });

  it('previews every DESIGN.md colour on /dev/design-system', () => {
    expect([...COLOR_TOKENS].sort()).toEqual([...lightColors.keys()].sort());
  });

  it('uses DESIGN.md radii, spacing and shadow', () => {
    expect(tailwindConfig.theme?.borderRadius).toEqual({ none: '0', ...radii });
    expect(tailwindConfig.theme?.extend?.spacing).toEqual(spacing);
    expect(floatShadow).not.toBe('');
    expect((tailwindConfig.theme?.boxShadow as Record<string, string>).float).toBe(floatShadow);
  });
});

describe('motion rules', () => {
  it('animates only inside prefers-reduced-motion: no-preference', () => {
    const animated: string[] = [];
    css.walkDecls(/^(animation|animation-name|will-change)$/, (decl) => {
      if (decl.value === 'none') return;
      animated.push(decl.prop);
      const guarded = insideAtRule(decl, 'media', 'prefers-reduced-motion: no-preference');
      expect(guarded, `${decl.prop}: ${decl.value}`).toBe(true);
    });
    expect(animated.length).toBeGreaterThan(0);
  });

  it('runs the scroll reveal only where scroll-driven animation is supported', () => {
    css.walkDecls('animation-timeline', (decl) => {
      expect(insideAtRule(decl, 'supports', 'animation-timeline: view()')).toBe(true);
    });
  });

  it('never hides .reveal content outside the animation (visible without JavaScript)', () => {
    css.walkRules(/\.reveal/, (rule) => {
      if (ancestors(rule).some((node) => isAtRule(node) && node.name === 'keyframes')) return;
      const props = rule.nodes.filter((node): node is Declaration => node.type === 'decl').map((decl) => decl.prop);
      expect(props.filter((prop) => ['opacity', 'transform', 'visibility', 'display'].includes(prop))).toEqual([]);
    });
  });
});
