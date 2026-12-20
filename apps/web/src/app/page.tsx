import Image from 'next/image';
import { useTranslations } from 'next-intl';
import logo from '../../../../brand/logo/stockbox-symbol.svg';

export default function HomePage() {
  const t = useTranslations('home');
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-section-gap px-page-padding">
      <Image src={logo} alt="Stockbox" width={56} height={56} priority />
      <h1 className="text-h1">{t('headline')}</h1>
      <p className="text-body-lg text-muted-foreground">{t('body')}</p>
      <button
        type="button"
        disabled
        className="h-control-height self-start rounded-lg bg-primary px-control-padding-x text-label text-primary-foreground disabled:opacity-60"
      >
        {t('signIn')} · {t('soon')}
      </button>
    </main>
  );
}
