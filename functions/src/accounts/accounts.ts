import type { Auth } from 'firebase-admin/auth';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import type { TokenCipher } from '../google/cloud';
import { GoogleOAuthError, type GoogleIdentity, type GoogleOAuth } from '../google/oauth';

/** The owner has to sign in again: Google no longer accepts our stored permission. */
export class NeedsReauthError extends Error {
  constructor() {
    super('Google access was revoked; the owner must sign in again');
    this.name = 'NeedsReauthError';
  }
}

export interface AccountsDeps {
  auth: Auth;
  db: Firestore;
  oauth: GoogleOAuth;
  cipher: TokenCipher;
}

/** Google's `sub` never changes, unlike the email address. */
export const uidFor = (sub: string) => `google_${sub}`;

const hasCode = (error: unknown, code: string) => (error as { code?: string }).code === code;

export class Accounts {
  constructor(private readonly deps: AccountsDeps) {}

  private user(uid: string) {
    return this.deps.db.collection('users').doc(uid);
  }
  /** Ciphertext only; firestore.rules deny every client read. */
  private google(uid: string) {
    return this.user(uid).collection('private').doc('google');
  }

  async hasRefreshToken(uid: string): Promise<boolean> {
    return (await this.google(uid).get()).exists;
  }

  /** Creates or updates the account after a successful Google sign-in. */
  async signIn(identity: GoogleIdentity, refreshToken: string | undefined, locale: 'id' | 'en') {
    const uid = uidFor(identity.sub);
    await this.upsertAuthUser(uid, identity);
    const { db, cipher } = this.deps;
    const ciphertext = refreshToken ? await cipher.encrypt(refreshToken, uid) : undefined;
    const owned = await this.ownedDatabases(uid);
    await db.runTransaction(async (tx) => {
      const existing = await tx.get(this.user(uid));
      tx.set(
        this.user(uid),
        {
          email: identity.email,
          displayName: identity.name ?? null,
          photoURL: identity.picture ?? null,
          lastSignInAt: FieldValue.serverTimestamp(),
          ...(existing.exists
            ? {}
            : { locale, plan: 'free', createdAt: FieldValue.serverTimestamp() }),
          ...(ciphertext ? { needsReauth: false } : {}),
        },
        { merge: true },
      );
      if (ciphertext) {
        tx.set(this.google(uid), { ciphertext, updatedAt: FieldValue.serverTimestamp() });
        for (const doc of owned) tx.update(doc.ref, { needsReauth: false });
      }
    });
    return uid;
  }

  /**
   * Access token for the owner's spreadsheets (ADR-002). When Google answers `invalid_grant`, the
   * owner and all their stores are flagged and the useless ciphertext is dropped, so the next
   * sign-in asks for permission again.
   */
  async accessTokenFor(ownerUid: string): Promise<string> {
    const snap = await this.google(ownerUid).get();
    const ciphertext = snap.get('ciphertext') as string | undefined;
    if (!ciphertext) throw new NeedsReauthError();
    const refreshToken = await this.deps.cipher.decrypt(ciphertext, ownerUid);
    try {
      return (await this.deps.oauth.refresh(refreshToken)).accessToken;
    } catch (error) {
      if (!(error instanceof GoogleOAuthError) || error.code !== 'invalid_grant') throw error;
      await this.markNeedsReauth(ownerUid, ciphertext);
      throw new NeedsReauthError();
    }
  }

  private async markNeedsReauth(uid: string, deadCiphertext: string) {
    const owned = await this.ownedDatabases(uid);
    await this.deps.db.runTransaction(async (tx) => {
      const current = await tx.get(this.google(uid));
      // The owner may have signed in again meanwhile: keep the newer permission.
      if (current.exists && current.get('ciphertext') !== deadCiphertext) return;
      tx.delete(this.google(uid));
      // The web app shows this as a banner; email/WhatsApp notice comes with Step 17.
      tx.set(this.user(uid), { needsReauth: true }, { merge: true });
      for (const doc of owned) tx.update(doc.ref, { needsReauth: true });
    });
  }

  /**
   * Right to erasure (UU PDP). Safe to repeat: the sign-in user goes last, so a failed run can be
   * retried. Spreadsheets stay in the owner's Drive. Step 17 adds the WhatsApp number links.
   */
  async deleteAccount(uid: string): Promise<void> {
    const { auth, db, cipher, oauth } = this.deps;
    const ciphertext = (await this.google(uid).get()).get('ciphertext') as string | undefined;
    if (ciphertext) await oauth.revoke(await cipher.decrypt(ciphertext, uid));
    for (const doc of await this.ownedDatabases(uid)) await db.recursiveDelete(doc.ref);
    const memberships = await db.collectionGroup('members').where('uid', '==', uid).get();
    await Promise.all(memberships.docs.map((doc) => db.recursiveDelete(doc.ref)));
    await db.recursiveDelete(db.collection('usage').doc(uid));
    await db.recursiveDelete(this.user(uid));
    await auth.deleteUser(uid).catch((error: unknown) => {
      if (!hasCode(error, 'auth/user-not-found')) throw error;
    });
  }

  private async ownedDatabases(uid: string) {
    return (await this.deps.db.collection('databases').where('ownerUid', '==', uid).get()).docs;
  }

  private async upsertAuthUser(uid: string, identity: GoogleIdentity) {
    const { auth } = this.deps;
    const profile = {
      email: identity.email,
      emailVerified: identity.emailVerified,
      displayName: identity.name,
      photoURL: identity.picture,
    };
    const save = async (data: Partial<typeof profile>) => {
      try {
        await auth.updateUser(uid, data);
      } catch (error) {
        if (!hasCode(error, 'auth/user-not-found')) throw error;
        await auth.createUser({ uid, ...data });
      }
    };
    try {
      await save(profile);
    } catch (error) {
      // The address was reassigned to another Google account: identity is the uid, not the email.
      if (!hasCode(error, 'auth/email-already-exists')) throw error;
      await save({ displayName: identity.name, photoURL: identity.picture });
    }
  }
}
