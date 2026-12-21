import { Button, LogoLockup } from '@stockbox/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export default function HomePage() {
  const t = useTranslations();
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-section-gap px-page-padding">
      <LogoLockup />
      <h1 className="text-h1">{t('home.headline')}</h1>
      <p className="text-body-lg text-muted-foreground">{t('home.body')}</p>
      <Button asChild className="self-start">
        <Link href="/masuk">{t('home.signIn')}</Link>
      </Button>
    </main>
  );
}
