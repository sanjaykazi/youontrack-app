import { toast } from './toast';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8787/api';
const USER_HEADER = import.meta.env.VITE_USER_HEADER || 'x-user-id';

function readLocal(key: string) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function writeLocal(key: string, val: any) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

const DEVICE_KEY = 'youontrack:deviceId';
export function getDeviceId() {
  let id = '';
  try { id = localStorage.getItem(DEVICE_KEY) || ''; } catch {}
  if (!id) {
    id = `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
    try { localStorage.setItem(DEVICE_KEY, id); } catch {}
  }
  return id;
}
export function resetDeviceId() {
  try { localStorage.removeItem(DEVICE_KEY); } catch {}
}

function userId() {
  // stable, anonymous ID
  return getDeviceId();
}

export async function pushAllToCloudMongo() {
  const id = toast.show({ kind: 'loading', message: 'Pushing to server…' });
  try {
    const body: Record<string, any> = {
      'port:list': readLocal('port:list'),
      'port:hold': readLocal('port:hold'),
      'fin:expense': readLocal('fin:expense'),
      'fin:budget': readLocal('fin:budget'),
      'fin:net': readLocal('fin:net'),
      'loan:list': readLocal('loan:list'),
      'fin:invest': readLocal('fin:invest'),
      'salary:payroll': readLocal('salary:payroll'),
      'purch:goals': readLocal('purch:goals'),
      'youontrack:plan': readLocal('youontrack:plan'),
    };
    const res = await fetch(`${API_BASE}/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [USER_HEADER]: userId() },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    toast.update(id, { kind: 'success', message: 'Pushed to server', duration: 2000 });
  } catch (e: any) {
    toast.update(id, { kind: 'error', message: e?.message || 'Push failed', duration: 5000 });
    throw e;
  }
}

export async function pullAllFromCloudMongo() {
  const id = toast.show({ kind: 'loading', message: 'Pulling from server…' });
  try {
    const res = await fetch(`${API_BASE}/sync/pull`, { headers: { [USER_HEADER]: userId() } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    Object.entries(data).forEach(([k, v]) => writeLocal(k, v));
    toast.update(id, { kind: 'success', message: 'Pulled from server', duration: 2000 });
  } catch (e: any) {
    toast.update(id, { kind: 'error', message: e?.message || 'Pull failed', duration: 5000 });
    throw e;
  }
}
