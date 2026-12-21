'use client';

import { cn, NavItem, useIsMobile } from '@stockbox/ui';
import { House, Package } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { key: 'home', href: '/beranda', icon: House },
  { key: 'stock', href: '/stok', icon: Package },
] as const;

/** Bottom bar on phones, a row under the header elsewhere. More items come with their steps. */
export function MainNav() {
  const t = useTranslations('nav');
  const path = usePathname();
  const mobile = useIsMobile();
  return (
    <nav
      aria-label={t('label')}
      className={cn(
        'flex bg-background',
        mobile
          ? 'fixed inset-x-0 bottom-0 z-40 border-t border-border pb-[env(safe-area-inset-bottom)]'
          : 'gap-1 border-b border-border px-page-padding py-2',
      )}
    >
      {ITEMS.map(({ key, href, icon: Icon }) => (
        <NavItem
          key={key}
          asChild
          icon={null}
          label={null}
          layout={mobile ? 'bottom' : 'sidebar'}
          active={path === href || path.startsWith(`${href}/`)}
        >
          <Link href={href}>
            <Icon aria-hidden />
            {t(key)}
          </Link>
        </NavItem>
      ))}
    </nav>
  );
}
