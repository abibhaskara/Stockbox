import { Alert, Button } from '@stockbox/ui';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { SignInShell } from '@/components/sign-in-shell';

export default async function SignInPage({ searchParams }: PageProps<'/masuk'>) {
  const t = await getTranslations();
  const deleted = (await searchParams).dihapus === '1';
  return (
    <SignInShell>
      {deleted ? (
        <Alert
          variant="success"
          title={t('account.deleted')}
          description={t('account.deletedBody')}
        />
      ) : null}
      <div className="flex flex-col gap-2">
        <h1 className="text-h1">{t('signIn.title')}</h1>
        <p className="text-body-lg text-muted-foreground">{t('signIn.body')}</p>
      </div>
      <Button asChild fullWidth>
        <Link href="/masuk/izin">{t('common.signInGoogle')}</Link>
      </Button>
      <p className="text-caption text-muted-foreground">{t('signIn.next')}</p>
    </SignInShell>
  );
}
