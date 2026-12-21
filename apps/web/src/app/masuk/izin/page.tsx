import { Alert, Button } from '@stockbox/ui';
import { Check, X } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { SignInShell } from '@/components/sign-in-shell';
import { googleSignInUrl, safePath } from '@/lib/paths';

/** Moment #1, "Is it safe to give access?": plain words before Google's own screen. */
export default async function ConsentPage({ searchParams }: PageProps<'/masuk/izin'>) {
  const t = await getTranslations();
  const { gagal, ke } = await searchParams;
  const errors: Record<string, { title: string; body: string }> = {
    ditolak: { title: t('signInError.deniedTitle'), body: t('signInError.deniedBody') },
    'izin-file': { title: t('signInError.fileTitle'), body: t('signInError.fileBody') },
    ulang: { title: t('signInError.retryTitle'), body: t('signInError.retryBody') },
  };
  const error = typeof gagal === 'string' ? errors[gagal] : undefined;

  return (
    <SignInShell>
      {error ? <Alert variant="warning" title={error.title} description={error.body} /> : null}
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">{t('consent.title')}</h1>
        <p className="text-body text-muted-foreground">{t('consent.body')}</p>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-h3">{t('consent.canTitle')}</h2>
        <ul className="flex flex-col gap-2">
          {[t('consent.can1'), t('consent.can2'), t('consent.can3')].map((text) => (
            <li key={text} className="flex gap-3 text-body">
              <Check
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-success-subtle-foreground"
              />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-h3">{t('consent.cannotTitle')}</h2>
        <ul className="flex flex-col gap-2">
          {[t('consent.cannot1'), t('consent.cannot2')].map((text) => (
            <li key={text} className="flex gap-3 text-body">
              <X aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <p className="text-body">{t('consent.tick')}</p>
      <div className="flex flex-col gap-2">
        <Button asChild fullWidth>
          {/* A plain link: this leaves the app for Google. */}
          <a href={googleSignInUrl(safePath(typeof ke === 'string' ? ke : undefined))}>
            {t('consent.continue')}
          </a>
        </Button>
        <Button asChild variant="ghost" fullWidth>
          <Link href="/masuk">{t('common.back')}</Link>
        </Button>
      </div>
      <p className="text-caption text-muted-foreground">{t('consent.wrongAccount')}</p>
    </SignInShell>
  );
}
