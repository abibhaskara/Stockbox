/** @jsxImportSource react */
'use client';

import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { useUi } from '../i18n';
import { cn } from '../lib/cn';

export type StepState = 'done' | 'current' | 'upcoming';

/** Onboarding progress (Masuk → Buat toko → Isi produk). Horizontal on desktop, vertical on mobile. */
export function Stepper({
  steps,
  className,
}: {
  steps: { label: ReactNode; state: StepState }[];
  className?: string;
}) {
  const { t } = useUi();
  return (
    <ol className={cn('flex flex-col gap-3 md:flex-row md:items-center md:gap-6', className)}>
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={step.state === 'current' ? 'step' : undefined}
          className={cn(
            'flex items-center gap-2 text-body',
            step.state === 'current' && 'font-semibold',
            step.state === 'upcoming' && 'text-muted-foreground',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-caption',
              step.state === 'done' && 'bg-primary text-primary-foreground',
              step.state === 'current' && 'border-2 border-primary text-primary',
              step.state === 'upcoming' && 'border border-border',
            )}
          >
            {step.state === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
          </span>
          {step.label}
          {step.state !== 'upcoming' ? (
            <span className="sr-only">
              ({step.state === 'done' ? t('stepDone') : t('stepCurrent')})
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
