'use client';

import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
} from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { canManage, type StoreSummary } from '@/lib/stores';
import { useSession } from './session';

type State = 'idle' | 'working' | 'failed' | 'needs_reauth' | { kept: number };

/** Says that the example products are not real, and clears them in one go. */
export function SampleData({ store }: { store: StoreSummary }) {
  const t = useTranslations('samples');
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>('idle');
  /** One key for all tries, so a lost answer never records the removal twice. */
  const [key] = useState(() => crypto.randomUUID());

  async function remove() {
    setState('working');
    try {
      const res = await fetch(`/api/stores/${store.id}/remove-samples`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${await user.getIdToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ key }),
      });
      const body = (await res.json()) as { kept?: number; error?: string };
      if (!res.ok) return setState(body.error === 'needs_reauth' ? 'needs_reauth' : 'failed');
      setState({ kept: body.kept ?? 0 });
      setOpen(false);
    } catch {
      setState('failed');
    }
  }

  if (typeof state === 'object') {
    return (
      <Alert
        variant="success"
        title={t('removed')}
        description={state.kept ? t('kept', { count: state.kept }) : undefined}
      />
    );
  }
  if (!store.hasSamples || !canManage(store)) return null;
  return (
    <Card>
      <CardTitle>{t('title')}</CardTitle>
      <CardContent>
        <CardDescription>{t('body')}</CardDescription>
        <Button variant="outline" className="self-start" onClick={() => setOpen(true)}>
          {t('remove')}
        </Button>
      </CardContent>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (state === 'working') return;
          setOpen(next);
          setState('idle');
        }}
      >
        <DialogContent
          title={t('confirmTitle')}
          description={t('confirmBody')}
          footer={
            <>
              <DialogClose asChild>
                <Button variant="secondary" disabled={state === 'working'}>
                  {t('cancel')}
                </Button>
              </DialogClose>
              <Button
                variant="destructive"
                loading={state === 'working'}
                onClick={() => void remove()}
              >
                {t('confirm')}
              </Button>
            </>
          }
        >
          {state === 'failed' ? <Alert variant="destructive" title={t('failed')} /> : null}
          {state === 'needs_reauth' ? <Alert variant="warning" title={t('needsReauth')} /> : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
