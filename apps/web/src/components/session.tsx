'use client';

import { Spinner } from '@stockbox/ui';
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { firebase } from '@/lib/firebase';

export interface Profile {
  plan?: string;
  needsReauth?: boolean;
}
interface Session {
  user: User;
  profile: Profile | undefined;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<Session | undefined>(undefined);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside RequireSession');
  return session;
}

/**
 * Shows its children to signed-in people only. The pages themselves hold no data: Firestore rules
 * and the API check every read and write, so this guard is about navigation, not protection.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const t = useTranslations('common');
  const router = useRouter();
  const [user, setUser] = useState<User | null>();
  const [profile, setProfile] = useState<Profile>();

  useEffect(() => onAuthStateChanged(firebase().auth, setUser), []);
  useEffect(() => {
    if (user === null) router.replace('/masuk');
  }, [user, router]);
  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    // On error (e.g. right after sign-out) keep what we have; nothing here is critical.
    return onSnapshot(
      doc(firebase().db, 'users', uid),
      (snap) => setProfile(snap.data() as Profile | undefined),
      () => {},
    );
  }, [uid]);

  const session = useMemo(
    () => user && { user, profile, signOut: () => firebaseSignOut(firebase().auth) },
    [user, profile],
  );
  if (!session) {
    return (
      <main className="flex min-h-dvh items-center justify-center gap-3 text-muted-foreground">
        <Spinner />
        <span role="status">{t('loading')}</span>
      </main>
    );
  }
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
