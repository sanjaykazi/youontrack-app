import React from 'react';
import { useAuth } from '../lib/auth';
import { toast } from '../lib/toast';
// Switch to Mongo-backed sync
import { pushAllToCloudMongo as pushAllToCloud, pullAllFromCloudMongo as pullAllFromCloud, getDeviceId, resetDeviceId } from '../lib/cloud-mongo';

import { ALL_NAV_ITEMS, DEFAULT_DOCK_KEYS } from '../lib/nav';
import Icon from '../components/Icon';
import type { ThemeMode } from '../lib/theme';
import { getTheme as getThemePref, setTheme as setThemePref } from '../lib/theme';

export default function Settings() {
  const { user } = useAuth();
  const [busy, setBusy] = React.useState<'idle'|'push'|'pull'>('idle');
  const [msg, setMsg] = React.useState<string>('');

  function withTimeout<T>(p: Promise<T>, ms: number, label: string) {
    return new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms/1000)}s`)), ms);
      p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
    });
  }

  async function doPush() {
    if (!navigator.onLine) { toast.show({ kind: 'error', message: 'You are offline. Connect to the internet and try again.', duration: 4000 }); return; }
    const id = toast.show({ kind: 'loading', message: 'Pushing data to cloud…' });
    try {
      setBusy('push'); setMsg('');
      await withTimeout(pushAllToCloud(), 20000, 'Push');
      toast.update(id, { kind: 'success', message: 'Pushed local data to cloud', duration: 2500 });
      setMsg('Pushed local data to cloud.');
    } catch (e: any) {
      const msg = e?.message || 'Failed to push';
      toast.update(id, { kind: 'error', message: msg, duration: 6000 });
      setMsg(msg);
    } finally { setBusy('idle'); }
  }
  async function doPull() {
    if (!navigator.onLine) { toast.show({ kind: 'error', message: 'You are offline. Connect to the internet and try again.', duration: 4000 }); return; }
    const id = toast.show({ kind: 'loading', message: 'Pulling data from cloud…' });
    try {
      setBusy('pull'); setMsg('');
      await withTimeout(pullAllFromCloud(), 20000, 'Pull');
      toast.update(id, { kind: 'success', message: 'Pulled cloud data to this device', duration: 2500 });
      setMsg('Pulled cloud data to this device.');
    } catch (e: any) {
      const msg = e?.message || 'Failed to pull';
      toast.update(id, { kind: 'error', message: msg, duration: 6000 });
      setMsg(msg);
    } finally { setBusy('idle'); }
  }

  const [deviceId, setDeviceId] = React.useState<string>(() => getDeviceId());

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Appearance</h2>
        <ThemeSelector />
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Cloud Sync</h2>
        <p className="mt-2 text-sm text-gray-700">Signed in as: {user?.email || user?.uid || 'Anonymous device'}</p>
        <p className="mt-1 text-xs text-gray-500">Using server API with anonymous device ID for persistence.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button disabled={busy!=='idle'} className={`rounded-md px-3 py-2 text-white ${busy==='idle' ? 'bg-black' : 'bg-gray-400 cursor-not-allowed'}`} onClick={doPush}>Push to Server</button>
          <button disabled={busy!=='idle'} className={`rounded-md px-3 py-2 text-white ${busy==='idle' ? 'bg-black' : 'bg-gray-400 cursor-not-allowed'}`} onClick={doPull}>Pull from Server</button>
        </div>
        {msg && <p className="mt-2 text-sm text-gray-700">{msg}</p>}
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Device</h2>
        <div className="mt-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-gray-600">Device ID:</div>
            <code className="rounded bg-gray-100 dark:bg-gray-800 px-2 py-1">{deviceId}</code>
            <button
              className="rounded-md border px-2 py-1 text-xs"
              onClick={async ()=> { try { await navigator.clipboard.writeText(deviceId); } catch {} toast.show({ kind: 'success', message: 'Copied', duration: 1500 }); }}
            >Copy</button>
            <button
              className="rounded-md border px-2 py-1 text-xs text-red-600"
              onClick={()=> { if (!confirm('Reset device ID? Old server data stays under the previous ID.')) return; resetDeviceId(); const nid = getDeviceId(); setDeviceId(nid); toast.show({ kind: 'success', message: 'Device ID reset', duration: 2000 }); }}
            >Reset ID</button>
          </div>
          <div className="mt-1 text-xs text-gray-500">This ID is sent as the {import.meta.env.VITE_USER_HEADER || 'x-user-id'} header to the server.</div>
        </div>
      </section>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Left Dock</h2>
        <p className="mt-1 text-sm text-gray-700">Choose which modules appear in the left navigation. Drag to reorder.</p>
        <DockSelector />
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

function ThemeSelector() {
  const [mode, setMode] = React.useState<ThemeMode>(() => getThemePref());
  React.useEffect(() => { setThemePref(mode); }, [mode]);
  return (
    <div className="mt-2 flex items-center gap-3 text-sm">
      <label className="inline-flex items-center gap-2"><input type="radio" name="theme" value="light" checked={mode==='light'} onChange={()=> setMode('light')} /> Light</label>
      <label className="inline-flex items-center gap-2"><input type="radio" name="theme" value="dark" checked={mode==='dark'} onChange={()=> setMode('dark')} /> Dark</label>
      <label className="inline-flex items-center gap-2"><input type="radio" name="theme" value="system" checked={mode==='system'} onChange={()=> setMode('system')} /> System</label>
    </div>
  );
}

function DockSelector() {
  const [all] = React.useState(ALL_NAV_ITEMS);
  const [keys, setKeys] = React.useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('youontrack:dock') || 'null') || DEFAULT_DOCK_KEYS; } catch { return DEFAULT_DOCK_KEYS; }
  });
  const [query, setQuery] = React.useState('');
  const [dragKey, setDragKey] = React.useState<string | null>(null);

  const save = React.useCallback((next: string[]) => {
    setKeys(next);
    try { localStorage.setItem('youontrack:dock', JSON.stringify(next)); } catch {}
    // Inform other components (LeftDock) to refresh
    window.dispatchEvent(new CustomEvent('youontrack:dock:update'));
  }, []);

  function toggle(k: string) {
    save(keys.includes(k) ? keys.filter(x=>x!==k) : [...keys, k]);
  }
  function move(k: string, dir: -1|1) {
    const arr = [...keys];
    const i = arr.indexOf(k); if (i<0) return;
    const j = i + dir; if (j<0 || j>=arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]]; save(arr);
  }
  function onDrop(beforeIndex: number) {
    if (!dragKey) return;
    const arr = keys.filter(k => k !== dragKey);
    arr.splice(beforeIndex, 0, dragKey);
    save(arr); setDragKey(null);
  }

  const available = all.filter(it => !keys.includes(it.key) && (!query || it.label.toLowerCase().includes(query.toLowerCase())));
  const selected = keys.map(k => all.find(it => it.key===k)!).filter(Boolean);

  return (
    <div className="mt-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm text-gray-500">Choose which modules appear in the left navigation. Drag to reorder.</div>
        <div className="flex items-center gap-2">
          <input value={query} onChange={(e)=> setQuery(e.target.value)} placeholder="Search modules" className="rounded-md border px-3 py-1.5 text-sm" />
          <button className="rounded-md border px-3 py-1.5 text-sm" onClick={()=> save(DEFAULT_DOCK_KEYS)}>Reset</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-md border p-3">
          <div className="text-sm font-medium text-gray-700 mb-2">Available</div>
          <div className="grid grid-cols-1 gap-2">
            {available.map(it => (
              <div key={it.key} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:bg-indigo-50/30">
                <div className="flex items-center gap-2"><Icon name={it.icon as any} className="h-5 w-5" /><span>{it.label}</span></div>
                <button className="rounded-md border px-2 py-1" onClick={()=> toggle(it.key)}>Add</button>
              </div>
            ))}
            {available.length===0 && <div className="text-sm text-gray-500">No matches</div>}
          </div>
        </div>
        <div className="rounded-md border p-3">
          <div className="text-sm font-medium text-gray-700 mb-2">In dock</div>
          <ul className="grid grid-cols-1 gap-2">
            {selected.map((it, idx) => (
              <li key={it.key}
                  className="flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:bg-indigo-50/30"
                  draggable
                  onDragStart={()=> setDragKey(it.key)}
                  onDragOver={(e)=> e.preventDefault()}
                  onDrop={()=> onDrop(idx)}
              >
                <div className="flex items-center gap-2 cursor-grab select-none" title="Drag to reorder">⋮⋮ <Icon name={it.icon as any} className="h-5 w-5" /><span>{it.label}</span></div>
                <div className="flex items-center gap-2">
                  <button className="rounded-md border px-2 py-1" onClick={()=> move(it.key, -1)}>↑</button>
                  <button className="rounded-md border px-2 py-1" onClick={()=> move(it.key, 1)}>↓</button>
                  <button className="rounded-md border px-2 py-1" onClick={()=> toggle(it.key)}>Remove</button>
                </div>
              </li>
            ))}
            {selected.length===0 && <li className="text-sm text-gray-500">Dock is empty</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

