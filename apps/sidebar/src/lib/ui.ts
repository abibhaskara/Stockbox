import { UiProvider, type UiLocale } from '@stockbox/ui';
import type { ComponentChildren, FunctionComponent } from 'preact';

/**
 * @stockbox/ui is typed against React; leaf components work as-is in Preact JSX, but components that
 * take Preact children need their prop types restated. Runtime is preact/compat (vite.config.ts).
 */
export const UiRoot = UiProvider as unknown as FunctionComponent<{
  locale: UiLocale;
  children: ComponentChildren;
}>;
