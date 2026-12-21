'use client';

import { collectionGroup, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { firebase } from '@/lib/firebase';
import { currentStore, type StoreSummary } from '@/lib/stores';
import { useSession } from './session';

interface Stores {
  /** Every store this person belongs to, by name; undefined while loading. */
  stores: StoreSummary[] | 'failed' | undefined;
  /** The store being worked on. None when there are several and nobody chose yet. */
  current: StoreSummary | undefined;
  open: (storeId: string) => void;
}

const StoresContext = createContext<Stores | undefined>(undefined);

export function useStores(): Stores {
  const stores = useContext(StoresContext);
  if (!stores) throw new Error('useStores must be used inside StoresProvider');
  return stores;
}

/** Remembered per account on this device: a shared laptop must not mix people up. */
const chosenKey = (uid: string) => `stockbox.store.${uid}`;
function readChosen(uid: string): string | undefined {
  try {
    return localStorage.getItem(chosenKey(uid)) ?? undefined;
  } catch {
    return undefined; // storage is blocked: the choice lasts until the page is reloaded
  }
}

type StoreDoc = Omit<StoreSummary, 'id' | 'role'>;

export function StoresProvider({ children }: { children: ReactNode }) {
  const { uid } = useSession().user;
  const [roles, setRoles] = useState<Record<string, string> | 'failed'>();
  /** null: the store is gone or no longer shared with this person. */
  const [docs, setDocs] = useState<Record<string, StoreDoc | null>>({});
  const [chosen, setChosen] = useState(() => readChosen(uid));

  useEffect(
    () =>
      onSnapshot(
        query(collectionGroup(firebase().db, 'members'), where('uid', '==', uid)),
        (snap) =>
          setRoles(
            Object.fromEntries(
              snap.docs.map((d) => [d.ref.parent.parent!.id, String(d.get('role'))]),
            ),
          ),
        () => setRoles('failed'),
      ),
    [uid],
  );

  const ids = typeof roles === 'object' ? Object.keys(roles).sort().join(' ') : '';
  useEffect(() => {
    const stops = ids
      .split(' ')
      .filter(Boolean)
      .map((id) => {
        const set = (value: StoreDoc | null) => setDocs((old) => ({ ...old, [id]: value }));
        return onSnapshot(
          doc(firebase().db, 'databases', id),
          (snap) =>
            set(
              snap.exists()
                ? {
                    name: String(snap.get('name')),
                    spreadsheetId: String(snap.get('spreadsheetId')),
                    template: String(snap.get('template')),
                    needsReauth: snap.get('needsReauth') === true,
                    hasSamples: snap.get('hasSamples') === true,
                  }
                : null,
            ),
          () => set(null),
        );
      });
    return () => stops.forEach((stop) => stop());
  }, [ids]);

  const open = useCallback(
    (storeId: string) => {
      setChosen(storeId);
      try {
        localStorage.setItem(chosenKey(uid), storeId);
      } catch {
        // see readChosen
      }
    },
    [uid],
  );

  const value = useMemo((): Stores => {
    if (roles === undefined || roles === 'failed') {
      return { stores: roles, current: undefined, open };
    }
    const all = Object.entries(roles);
    if (all.some(([id]) => docs[id] === undefined)) {
      return { stores: undefined, current: undefined, open };
    }
    const stores = all
      .flatMap(([id, role]) => (docs[id] ? [{ id, role, ...docs[id] }] : []))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return { stores, current: currentStore(stores, chosen), open };
  }, [roles, docs, chosen, open]);

  return <StoresContext.Provider value={value}>{children}</StoresContext.Provider>;
}
