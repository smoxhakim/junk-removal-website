import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

// Brick & Harbor design system. DESIGN.md is the spec; colour values live in
// src/app/globals.css as CSS variables (light, dark, and data-theme overrides)
// and tests/design/tokens.test.ts checks both files against DESIGN.md.
//
// Colours, radii, font sizes and shadows REPLACE Tailwind's defaults on purpose:
// only DESIGN.md tokens exist, so there is no royal blue, pill radius or
// second shadow to reach for by accident.

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

// Tailwind's `dark:` variant matches exactly when the dark tokens apply: the OS
// asks for dark (unless inside a forced-light subtree), or inside a forced-dark
// subtree. Components normally need no `dark:` at all, because tokens switch.
const darkVariant = [
  "@media (prefers-color-scheme: dark) { &:not([data-theme='light'], [data-theme='light'] *) }",
  "&:is([data-theme='dark'], [data-theme='dark'] *)",
];

const config: Config = {
  content: ['./src/app/**/*.{ts,tsx}', './src/components/**/*.{ts,tsx}'],
  darkMode: ['variant', darkVariant],
  theme: {
    screens: {
      xs: '390px', // side padding steps from 16px to 20px (DESIGN.md "Layout")
      ...defaultTheme.screens,
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      inherit: 'inherit',
      background: token('background'),
      surface: { DEFAULT: token('surface'), 2: token('surface-2') },
      text: { DEFAULT: token('text'), muted: token('text-muted') },
      border: token('border'), // "curb": input borders
      hairline: token('hairline'), // panels and dividers
      primary: {
        DEFAULT: token('primary'),
        hover: token('primary-hover'),
        tint: token('primary-tint'),
      },
      'on-primary': token('on-primary'),
      accent: token('accent'), // brick: small marks only, never text or errors
      'brick-line': token('brick-line'),
      success: { DEFAULT: token('success'), tint: token('success-tint') },
      warning: { DEFAULT: token('warning'), tint: token('warning-tint') },
      error: { DEFAULT: token('error'), tint: token('error-tint') },
      focus: token('focus'),
      'ink-chip': token('ink-chip'),
      'on-ink-chip': token('on-ink-chip'),
    },
    fontFamily: {
      // Variables are set by next/font in src/app/fonts.ts.
      sans: ['var(--font-body)', ...defaultTheme.fontFamily.sans],
      display: ['var(--font-display)', ...defaultTheme.fontFamily.sans],
    },
    fontSize: {
      display: [
        'clamp(2.1rem, 1.5rem + 3vw, 3.5rem)',
        { lineHeight: '1.02', letterSpacing: '-0.02em', fontWeight: '760' },
      ],
      h2: [
        'clamp(1.6rem, 1.3rem + 1.4vw, 2.25rem)',
        { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '720' },
      ],
      h3: ['1.25rem', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '700' }],
      body: ['1.0625rem', { lineHeight: '1.55', fontWeight: '400' }],
      label: ['0.9375rem', { lineHeight: '1.35', letterSpacing: '0em', fontWeight: '650' }],
      button: ['1rem', { lineHeight: '1.2', fontWeight: '650' }],
      // DESIGN.md gives the wordmark's weight, width and tracking but no size;
      // 1.5rem / 1.75rem are the sizes of the approved preview.
      wordmark: ['1.5rem', { lineHeight: '1.05', letterSpacing: '-0.035em', fontWeight: '800' }],
      'wordmark-lg': ['1.75rem', { lineHeight: '1.05', letterSpacing: '-0.035em', fontWeight: '800' }],
    },
    borderRadius: {
      none: '0',
      sm: '4px', // inputs, tags, photo labels
      md: '6px', // buttons
      lg: '10px', // panels, photos
    },
    boxShadow: {
      none: 'none',
      // The one soft offset shadow for floating panels (DESIGN.md "Elevation & Depth").
      float: '0 1px 2px rgba(26,32,41,.08), 0 6px 16px -6px rgba(26,32,41,.16)',
      // The same shadow cast upward, for the mobile call bar.
      'float-up': '0 -1px 2px rgba(26,32,41,.08), 0 -6px 16px -6px rgba(26,32,41,.16)',
    },
    extend: {
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        '2xl': '48px',
        '3xl': '64px',
      },
      borderWidth: {
        '1.5': '1.5px', // curb input borders
      },
      borderColor: {
        // Plain `border` draws a hairline (panels, dividers); preflight reads this too.
        DEFAULT: 'rgb(var(--hairline))',
      },
      maxWidth: {
        content: '1160px',
      },
      textUnderlineOffset: {
        3: '3px',
      },
      minHeight: {
        touch: '48px',
      },
    },
  },
  plugins: [],
};

export default config;
