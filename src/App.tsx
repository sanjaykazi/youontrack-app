import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Icon from './components/Icon';
import Toaster from './components/Toaster';
import { ALL_NAV_ITEMS, DEFAULT_DOCK_KEYS } from './lib/nav';
import type { ThemeMode } from './lib/theme';
import { getTheme as getThemePref, setTheme as setThemePref } from './lib/theme';

import { useAuth } from './lib/auth';
import { hasAnyCloudData, pullAllFromCloud, pushAllToCloud } from './lib/cloud';

export default function App() {
  const { user } = useAuth();
  const [dockOpen, setDockOpen] = React.useState<boolean>(() => {
    try { const v = localStorage.getItem('youontrack:dock:open'); return v ? JSON.parse(v) : true; } catch { return true; }
  });
  React.useEffect(() => { try { localStorage.setItem('youontrack:dock:open', JSON.stringify(dockOpen)); } catch {} }, [dockOpen]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) return;
      try {
        const exists = await hasAnyCloudData();
        if (cancelled) return;
        if (exists) await pullAllFromCloud(); else await pushAllToCloud();
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [user]);

  return (
    <div className="min-h-screen flex">
      {/* Left dock */}
      {dockOpen && (
        <aside className="hidden md:flex md:w-60 lg:w-64 flex-col border-r bg-white dark:bg-slate-900 dark:border-slate-700">
          <div className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-slate-800 dark:to-slate-800 dark:border-slate-700">
            <Link to="/" className="font-semibold tracking-tight text-indigo-700 dark:text-indigo-300">YouOnTrack</Link>
            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <button aria-label="Collapse dock" className="rounded-md border px-2 py-1 text-sm hover:bg-indigo-50 dark:border-slate-600 dark:bg-slate-900 dark:hover:bg-slate-800" onClick={()=> setDockOpen(false)}>⟨</button>
            </div>
          </div>
          <LeftDock />
          <div className="mt-auto p-3">
            <AuthControls />
          </div>
        </aside>
      )}
      {/* Content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar for small screens */}
        <header className="md:hidden border-b bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-slate-800 dark:to-slate-800 dark:border-slate-700">
          <div className="mx-auto px-4 py-3 flex items-center justify-between">
            <Link to="/" className="font-semibold tracking-tight text-indigo-700 dark:text-indigo-300">YouOnTrack</Link>
            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <AuthControls compact />
            </div>
          </div>
        </header>
        {/* Show button when dock is hidden (desktop) */}
        {!dockOpen && (
          <button aria-label="Expand dock" className="hidden md:flex fixed top-3 left-3 z-20 rounded-md border bg-white/90 px-2 py-1 text-sm shadow-sm hover:bg-indigo-50 dark:bg-slate-900/90 dark:border-slate-700 dark:hover:bg-slate-800" onClick={()=> setDockOpen(true)}>☰</button>
        )}
        <main className="flex-1">
          <Outlet />
        </main>
        <footer className="relative">
          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-screen h-px bg-slate-200 dark:bg-slate-700 z-10"></div>
          <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-gray-500">© {new Date().getFullYear()} YouOnTrack</div>
        </footer>
      </div>
    <Toaster />
    </div>
  );
}

function EmailAuthMini({ onSignIn, onSignUp, onReset }: { onSignIn: (email: string, password: string) => Promise<void>; onSignUp: (email: string, password: string) => Promise<void>; onReset: (email: string) => Promise<void>; }) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [mode, setMode] = React.useState<'in'|'up'>('in');
  const [busy, setBusy] = React.useState(false);
  const doAction = async () => {
    try {
      setBusy(true);
      if (mode === 'in') await onSignIn(email, password); else await onSignUp(email, password);
      setEmail(''); setPassword('');
    } catch (e) {
      alert((e as Error).message || 'Auth error');
    } finally { setBusy(false); }
  };
  const doReset = async () => {
    try {
      if (!email) return alert('Enter your email first');
      setBusy(true);
      await onReset(email);
      alert('Reset link sent if email exists.');
    } catch (e) {
      alert((e as Error).message || 'Reset error');
    } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-2">
      <input type="email" placeholder="email" className="w-36 rounded-md border px-2 py-1 text-sm" value={email} onChange={(e)=> setEmail(e.target.value)} />
      <input type="password" placeholder="password" className="w-28 rounded-md border px-2 py-1 text-sm" value={password} onChange={(e)=> setPassword(e.target.value)} />
      <button disabled={busy} className={`rounded-md border px-3 py-1.5 text-sm ${busy?'opacity-60':''}`} onClick={doAction}>{mode==='in'?'Sign in':'Sign up'}</button>
      <button disabled={busy} className={`rounded-md border px-3 py-1.5 text-sm ${busy?'opacity-60':''}`} onClick={()=> setMode(mode==='in'?'up':'in')}>{mode==='in'?'Need account?':'Have account?'}</button>
      <button disabled={busy} className={`rounded-md border px-3 py-1.5 text-sm ${busy?'opacity-60':''}`} onClick={doReset}>Reset</button>
    </div>
  );
}

function ThemeToggle({ compact=false }: { compact?: boolean }) {
  const [mode, setMode] = React.useState<ThemeMode>(() => getThemePref());
  const cycle = React.useCallback(() => {
    setMode((m) => (m === 'light' ? 'dark' : m === 'dark' ? 'system' : 'light'));
  }, []);
  React.useEffect(() => { setThemePref(mode); }, [mode]);
  const label = mode === 'light' ? 'Light' : mode === 'dark' ? 'Dark' : 'System';
  const icon = mode === 'light' ? '☀︎' : mode === 'dark' ? '☾' : 'A';
  if (compact) {
    return (
      <button title={`Theme: ${label}`} aria-label={`Theme ${label}`} className="rounded-md border px-2 py-1 text-sm hover:bg-indigo-50" onClick={cycle}>{icon}</button>
    );
  }
  return (
    <div className="inline-flex rounded-md border p-0.5 text-sm" role="group" aria-label="Theme selector">
      {(['light','dark','system'] as ThemeMode[]).map((m)=> (
        <button key={m} onClick={()=> setMode(m)} className={`px-2.5 py-1 rounded-md ${mode===m?'bg-indigo-600 text-white':'text-gray-700 hover:bg-indigo-50'}`}>{m==='light'?'Light':m==='dark'?'Dark':'System'}</button>
      ))}
    </div>
  );
}

function LeftDock() {
  // dock selection from localStorage
  const read = () => { try { return JSON.parse(localStorage.getItem('youontrack:dock') || 'null') || DEFAULT_DOCK_KEYS; } catch { return DEFAULT_DOCK_KEYS; } };
  const [keys, setKeys] = React.useState<string[]>(read);
  React.useEffect(() => {
    const onUpdate = () => setKeys(read());
    window.addEventListener('youontrack:dock:update', onUpdate as any);
    window.addEventListener('storage', onUpdate);
    return () => { window.removeEventListener('youontrack:dock:update', onUpdate as any); window.removeEventListener('storage', onUpdate); };
  }, []);
  const items = ALL_NAV_ITEMS.filter(it => keys.includes(it.key));
  return (
    <nav className="flex-1 overflow-y-auto px-2 py-3 text-sm">
      <div className="space-y-1">
        {items.map(it => (
          <NavLink key={it.key} to={it.to} className={({ isActive }) => `flex items-center gap-2 rounded-md px-2 py-2 ${isActive ? 'bg-indigo-100 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300' : 'text-slate-700 hover:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-800'}`}>
            <Icon name={it.icon as any} className="h-5 w-5" />
            <span>{it.label}</span>
          </NavLink>
        ))}
      </div>
      <div className="mt-4">
        <NavLink to="/settings" className={({ isActive }) => `flex items-center gap-2 rounded-md px-2 py-2 ${isActive ? 'bg-indigo-100 text-indigo-700 dark:bg-slate-800 dark:text-indigo-300' : 'text-slate-700 hover:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-800'}`}>
          <Icon name="settings" className="h-5 w-5" />
          <span>Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}

function AuthControls({ compact = false }: { compact?: boolean }) {
  const { user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset, signOut } = useAuth();
  const [open, setOpen] = React.useState(false);
  if (loading) return null;

  // Signed-in view always inline
  if (user) {
    return (
      <div className="ml-3 flex items-center gap-2">
      {user.photoURL ? <img src={`${user.photoURL}?sz=64`} referrerPolicy="no-referrer" alt={user.displayName || 'User'} className="h-7 w-7 rounded-full" /> : null}
        <button className="rounded-md border px-3 py-1.5 text-sm bg-white hover:border-indigo-300 hover:bg-indigo-50 dark:bg-gray-800 dark:border-gray-600 dark:hover:bg-gray-700" onClick={signOut}>
          Sign out
        </button>
      </div>
    );
  }

  // Not signed in
  if (compact) {
    return (
      <button className="rounded-md border px-3 py-1.5 text-sm hover:border-indigo-300 hover:bg-indigo-50" onClick={signInWithGoogle}>
        Sign in
      </button>
    );
  }

  // Desktop inline controls (clean navbar: only a single button)
  return (
    <div className="ml-3 flex items-center gap-2">
      <button className="rounded-md border px-3 py-1.5 text-sm hover:border-indigo-300 hover:bg-indigo-50" onClick={signInWithGoogle}>
        Sign in
      </button>
    </div>
  );
}

