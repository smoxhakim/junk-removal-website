import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge cannot infer the custom names in tailwind.config.ts. Without
// this, cn('text-body', 'text-text') would treat both as colours and drop the
// font size. Keep these lists in step with tailwind.config.ts (utils.test.ts).
export const FONT_SIZE_TOKENS = ['display', 'h2', 'h3', 'body', 'label', 'button', 'wordmark', 'wordmark-lg'];
export const SPACING_TOKENS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'];
export const SHADOW_TOKENS = ['float', 'float-up'];
export const MAX_WIDTH_TOKENS = ['content'];
export const TOUCH_SIZE_TOKENS = ['touch'];

const twMerge = extendTailwindMerge({
  extend: {
    theme: { spacing: SPACING_TOKENS },
    classGroups: {
      'font-size': [{ text: FONT_SIZE_TOKENS }],
      shadow: [{ shadow: SHADOW_TOKENS }],
      'max-w': [{ 'max-w': MAX_WIDTH_TOKENS }],
      'min-h': [{ 'min-h': TOUCH_SIZE_TOKENS }],
    },
  },
});

/** Joins class names and resolves Tailwind conflicts (later classes win). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
