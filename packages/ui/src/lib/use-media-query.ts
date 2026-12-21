import { useSyncExternalStore } from 'react';

/** Subscribes to a CSS media query. Server render and the first client render assume `false`. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () =>
      typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false,
    () => false,
  );
}

/** Below 768px Select, Dialog and pickers become bottom Sheets (components.md). */
export const useIsMobile = (): boolean => useMediaQuery('(max-width: 767px)');
