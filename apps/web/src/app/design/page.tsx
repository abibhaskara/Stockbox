import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DesignGallery } from './gallery';

// Living style guide (Step 6): every @stockbox/ui component and state. Internal tool, not indexed.
// Sample copy here is fixture data that mirrors the FigCraft file, not product UI.
export const metadata: Metadata = {
  title: 'Stockbox — design system',
  robots: { index: false, follow: false },
};

export default function DesignPage() {
  return (
    <Suspense>
      <DesignGallery />
    </Suspense>
  );
}
