import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

import { useAuth } from './lib/auth';
import { hasAnyCloudData, pullAllFromCloud, pushAllToCloud } from './lib/cloud';

export default function App() {
  const { user } = useAuth();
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
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-blue-50 sticky top-0 z-10">
        <div className="relative mx-auto max-w-5xl px-4 py-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="font-semibold tracking-tight text-indigo-700">YouOnTrack</Link>
            {/* Compact auth trigger on small screens */}
            <div className="md:hidden"><AuthControls compact /></div>
          </div>
          <nav className="nav-scroll flex flex-wrap items-center gap-2 md:gap-4 text-sm">
            <NavLink to="/" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Home</NavLink>
            <NavLink to="/modules" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Modules</NavLink>
            <NavLink to="/plan" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Plan</NavLink>
            <NavLink to="/expenses" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Expenses</NavLink>
            <NavLink to="/sip" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>SIP</NavLink>
            <NavLink to="/import" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Import</NavLink>
            <NavLink to="/journal" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Journal</NavLink>
            <NavLink to="/books" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Books</NavLink>
            <NavLink to="/schedule" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Schedule</NavLink>
            <NavLink to="/networth" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Net Worth</NavLink>
            <NavLink to="/life" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Life</NavLink>
            <NavLink to="/loans" className={({ isActive }) => isActive ? 'text-indigo-700' : 'text-slate-600 hover:text-indigo-700'}>Loans</NavLink>
          </nav>
          {/* Full auth controls on desktop */}
          <div className="hidden md:flex items-center gap-2"><AuthControls /></div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-gray-500">
          © {new Date().getFullYear()} YouOnTrack
        </div>
      </footer>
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

function AuthControls({ compact = false }: { compact?: boolean }) {
  const { user, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset, signOut } = useAuth();
  const [open, setOpen] = React.useState(false);
  if (loading) return null;

  // Signed-in view always inline
  if (user) {
    return (
      <div className="ml-3 flex items-center gap-2">
      {user.photoURL ? <img src={`${user.photoURL}?sz=64`} referrerPolicy="no-referrer" alt={user.displayName || 'User'} className="h-7 w-7 rounded-full" /> : null}
        <button className="rounded-md border px-3 py-1.5 text-sm hover:border-indigo-300 hover:bg-indigo-50" onClick={signOut}>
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

