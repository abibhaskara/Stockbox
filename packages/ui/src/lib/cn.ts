import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge the Stockbox token names, otherwise it treats `text-label` (a font size)
// and `text-primary-foreground` (a color) as the same group and drops one of them.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'display',
        'h1',
        'h2',
        'h3',
        'body-lg',
        'body',
        'label',
        'caption',
        'control-font-size',
        'compact-title',
        'compact-body',
        'compact-label',
        'compact-caption',
      ],
      spacing: [
        'control-height',
        'control-padding-x',
        'control-gap',
        'page-padding',
        'section-gap',
      ],
    },
  },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

/** Focus ring from the design system: 2px gap in `background` + 2px `ring`. Never remove it. */
export const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';
