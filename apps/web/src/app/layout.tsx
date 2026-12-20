import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { UiProviders } from '../components/ui-providers';
import { isLocale } from '../i18n/config';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-poppins',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('title'), description: t('description') };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={poppins.variable}>
      <body>
        <NextIntlClientProvider>
          <UiProviders locale={isLocale(locale) ? locale : 'id'}>{children}</UiProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
