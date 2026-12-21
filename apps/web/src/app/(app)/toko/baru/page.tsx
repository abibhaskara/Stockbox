'use client';

import { Alert, Button, Checkbox, cn, Field, focusRing, Input } from '@stockbox/ui';
import { CheckCircle2, ExternalLink, Shapes, ShoppingBasket, Utensils } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useSession } from '@/components/session';
import { useStores } from '@/components/stores';
import { googleSignInUrl, sheetUrl } from '@/lib/paths';

const TEMPLATES = [
  { key: 'retail', icon: ShoppingBasket },
  { key: 'fnb', icon: Utensils },
  { key: 'blank', icon: Shapes },
] as const;

type State = 'idle' | 'working' | 'failed' | 'needs_reauth' | { spreadsheetId: string };

/** Flow 02: type of business → name → the owner's own Google Sheets file. */
export default function NewStorePage() {
  const t = useTranslations('newStore');
  const tCommon = useTranslations('common');
  const { user } = useSession();
  const { open } = useStores();
  const [template, setTemplate] = useState<(typeof TEMPLATES)[number]['key']>('retail');
  const [name, setName] = useState('');
  const [withSamples, setWithSamples] = useState(false);
  const [missing, setMissing] = useState(false);
  const [state, setState] = useState<State>('idle');

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setMissing(true);
    setState('working');
    try {
      const res = await fetch('/api/stores', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${await user.getIdToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          template,
          withSamples: withSamples && template !== 'blank',
        }),
      });
      const body = (await res.json()) as {
        storeId?: string;
        spreadsheetId?: string;
        error?: string;
      };
      if (res.ok && body.storeId && body.spreadsheetId) {
        open(body.storeId); // the new store is the one to work in now
        setState({ spreadsheetId: body.spreadsheetId });
      } else setState(body.error === 'needs_reauth' ? 'needs_reauth' : 'failed');
    } catch {
      setState('failed');
    }
  }

  if (typeof state === 'object') {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <CheckCircle2 aria-hidden className="size-12 text-success" />
        <h1 className="text-h1">{t('doneTitle')}</h1>
        <p role="status" className="text-body-lg text-muted-foreground">
          {t('doneBody', { name: name.trim() })}
        </p>
        <Button asChild>
          <a href={sheetUrl(state.spreadsheetId)} target="_blank" rel="noreferrer">
            {t('openSheet')}
            <ExternalLink aria-hidden />
          </a>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/beranda">{t('toHome')}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void create(e)} className="flex max-w-xl flex-col gap-section-gap">
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">{t('title')}</h1>
        <p className="text-body-lg text-muted-foreground">{t('body')}</p>
      </div>
      <fieldset className="flex flex-col gap-3" disabled={state === 'working'}>
        <legend className="mb-3 text-label">{t('kind')}</legend>
        {TEMPLATES.map(({ key, icon: Icon }) => (
          <label
            key={key}
            className={cn(
              'flex cursor-pointer items-center gap-4 rounded-lg border border-border p-4',
              'has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring',
              focusRing,
            )}
          >
            <input
              type="radio"
              name="template"
              value={key}
              checked={template === key}
              onChange={() => setTemplate(key)}
              className="size-5 shrink-0 accent-primary"
            />
            <span className="flex flex-1 flex-col">
              <span className="text-label font-semibold">{t(key)}</span>
              <span className="text-caption text-muted-foreground">{t(`${key}Hint`)}</span>
            </span>
            <Icon aria-hidden className="size-6 text-muted-foreground" />
          </label>
        ))}
      </fieldset>
      <Field label={t('name')} error={missing ? t('nameMissing') : undefined}>
        <Input
          value={name}
          maxLength={100}
          placeholder={t('namePlaceholder')}
          disabled={state === 'working'}
          onChange={(e) => {
            setName(e.target.value);
            setMissing(false);
          }}
        />
      </Field>
      {template === 'blank' ? null : (
        <div className="flex flex-col">
          <Checkbox
            label={t('withSamples')}
            checked={withSamples}
            disabled={state === 'working'}
            onCheckedChange={(checked) => setWithSamples(checked === true)}
          />
          <p className="text-caption text-muted-foreground">{t('withSamplesHint')}</p>
        </div>
      )}
      {state === 'failed' ? <Alert variant="destructive" title={t('failed')} /> : null}
      {state === 'needs_reauth' ? (
        <Alert
          variant="warning"
          title={t('needsReauth')}
          action={
            <Button asChild size="sm">
              <a href={googleSignInUrl('/toko/baru')}>{tCommon('signInGoogle')}</a>
            </Button>
          }
        />
      ) : null}
      <div className="flex flex-col gap-3">
        <Button type="submit" loading={state === 'working'}>
          {t('create')}
        </Button>
        {state === 'working' ? (
          <p role="status" className="text-body text-muted-foreground">
            {t('working')}
          </p>
        ) : null}
      </div>
    </form>
  );
}
