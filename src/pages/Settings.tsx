import React from 'react';
import { useAuth } from '../lib/auth';
import { pushAllToCloud, pullAllFromCloud } from '../lib/cloud';

export default function Settings() {
  const { user } = useAuth();
  const [busy, setBusy] = React.useState<'idle'|'push'|'pull'>('idle');
  const [msg, setMsg] = React.useState<string>('');

  async function doPush() {
    try { setBusy('push'); setMsg(''); await pushAllToCloud(); setMsg('Pushed local data to cloud.'); }
    catch (e: any) { setMsg(e?.message || 'Failed to push'); }
    finally { setBusy('idle'); }
  }
  async function doPull() {
    try { setBusy('pull'); setMsg(''); await pullAllFromCloud(); setMsg('Pulled cloud data to this device.'); }
    catch (e: any) { setMsg(e?.message || 'Failed to pull'); }
    finally { setBusy('idle'); }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Cloud Sync</h2>
        <p className="mt-2 text-sm text-gray-700">Signed in as: {user?.email || user?.uid || 'Not signed in'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={!user || busy!=='idle'} className={`rounded-md px-3 py-2 text-white ${user && busy==='idle' ? 'bg-black' : 'bg-gray-400 cursor-not-allowed'}`} onClick={doPush}>Push to Cloud</button>
          <button disabled={!user || busy!=='idle'} className={`rounded-md px-3 py-2 text-white ${user && busy==='idle' ? 'bg-black' : 'bg-gray-400 cursor-not-allowed'}`} onClick={doPull}>Pull from Cloud</button>
        </div>
        {msg && <p className="mt-2 text-sm text-gray-700">{msg}</p>}
        {!user && <p className="mt-2 text-sm text-red-600">Sign in to enable cloud sync.</p>}
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Security & Sync</h2>
        <ul className="mt-3 list-disc pl-5 text-sm text-gray-700 space-y-1">
          <li>Local encryption for sensitive records (planned)</li>
          <li>Automatic background sync (planned)</li>
          <li>Cloud backup with end-to-end encryption (planned)</li>
        </ul>
      </section>
    </div>
  );
}

