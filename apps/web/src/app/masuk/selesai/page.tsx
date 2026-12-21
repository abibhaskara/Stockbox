import { Suspense } from 'react';
import { FinishSignIn } from './finish';

export default function FinishPage() {
  return (
    <Suspense>
      <FinishSignIn />
    </Suspense>
  );
}
