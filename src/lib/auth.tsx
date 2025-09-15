import React from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInWithPopup, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithRedirect, getRedirectResult } from 'firebase/auth';
import { getFirebaseAuth, googleProvider, tryGetFirebaseAuth } from './firebase';

export type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const auth = tryGetFirebaseAuth();
    if (!auth) { setLoading(false); return; }
    // Pick up redirect results if any (no-op if none)
    getRedirectResult(auth).catch(() => {});
    const unsub = onAuthStateChanged(auth, (u: User | null) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = React.useCallback(async () => {
    const auth = tryGetFirebaseAuth();
    if (!auth) { console.warn('Google sign-in unavailable: Firebase not configured'); return; }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      const code = e?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
      } else {
        throw e;
      }
    }
  }, []);

  const signInWithEmail = React.useCallback(async (email: string, password: string) => {
    const auth = tryGetFirebaseAuth();
    if (!auth) throw new Error('Auth not configured');
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpWithEmail = React.useCallback(async (email: string, password: string) => {
    const auth = tryGetFirebaseAuth();
    if (!auth) throw new Error('Auth not configured');
    await createUserWithEmailAndPassword(auth, email, password);
  }, []);

  const sendReset = React.useCallback(async (email: string) => {
    const auth = tryGetFirebaseAuth();
    if (!auth) throw new Error('Auth not configured');
    await sendPasswordResetEmail(auth, email);
  }, []);

  const doSignOut = React.useCallback(async () => {
    const auth = tryGetFirebaseAuth();
    if (!auth) return;
    await signOut(auth);
  }, []);

  const value: AuthContextValue = { user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset: sendReset, signOut: doSignOut };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

