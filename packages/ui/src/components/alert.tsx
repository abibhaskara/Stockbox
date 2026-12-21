/** @jsxImportSource react */
'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Info, Sparkles } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';

const alertVariants = cva('flex gap-3 rounded-lg p-4 text-body [&>svg]:size-5 [&>svg]:shrink-0', {
  variants: {
    variant: {
      default: 'border border-border bg-background text-foreground',
      destructive:
        'bg-destructive-subtle text-foreground [&_[data-slot=title]]:text-destructive-subtle-foreground [&>svg]:text-destructive-subtle-foreground',
      warning:
        'bg-warning-subtle text-foreground [&_[data-slot=title]]:text-warning-subtle-foreground [&>svg]:text-warning-subtle-foreground',
      success:
        'bg-success-subtle text-foreground [&_[data-slot=title]]:text-success-subtle-foreground [&>svg]:text-success-subtle-foreground',
      info: 'bg-info-subtle text-foreground [&_[data-slot=title]]:text-info-subtle-foreground [&>svg]:text-info-subtle-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
});

const ICONS = {
  default: FileSpreadsheet,
  destructive: AlertCircle,
  warning: AlertCircle,
  success: CheckCircle2,
  info: Info,
} as const;

export type AlertProps = Omit<ComponentProps<'div'>, 'title'> &
  VariantProps<typeof alertVariants> & {
    title: ReactNode;
    description?: ReactNode;
    /** Assistant output: shows the ✦ icon instead of the info icon. */
    ai?: boolean;
    icon?: ReactNode;
    /** e.g. <Button size="sm">Perbaiki</Button> */
    action?: ReactNode;
  };

/** Inline message. `role="alert"` only for Destructive; the rest are `role="status"`. */
export function Alert({
  variant,
  title,
  description,
  ai,
  icon,
  action,
  className,
  ...props
}: AlertProps) {
  const Icon = ai ? Sparkles : ICONS[variant ?? 'default'];
  return (
    <div
      role={variant === 'destructive' ? 'alert' : 'status'}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {icon ?? <Icon aria-hidden />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p data-slot="title" className="font-semibold">
          {title}
        </p>
        {description ? <div>{description}</div> : null}
      </div>
      {action ? <div className="shrink-0 self-center">{action}</div> : null}
    </div>
  );
}
