import { Bricolage_Grotesque, Source_Sans_3 } from 'next/font/google';

// The two families DESIGN.md allows (no third family: Source Sans 3's tabular
// figures cover phone numbers, times and prices).
//
// next/font 16.4 only accepts extra axes when the weight is 'variable', so both
// faces load their full variable weight axis. Bricolage adds the two axes
// DESIGN.md uses: optical size (auto) and width (90% display, 85% wordmark).

export const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz', 'wdth'],
  display: 'swap',
  variable: '--font-display',
});

export const bodyFont = Source_Sans_3({
  subsets: ['latin'],
  style: ['normal'],
  display: 'swap',
  variable: '--font-body',
});
