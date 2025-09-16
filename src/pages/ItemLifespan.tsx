import React from 'react';
import { useLocalList } from '../lib/hooks';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

type LifeItem = {
  name: string;
  category?: string;
  price?: string;
  boughtOn: string; // ISO date
  endedOn?: string; // ISO date
  status: 'active'|'ended'|'lost';
  note?: string;
};

export default function ItemLifespan() {
  const items = useLocalList<LifeItem>('life:items', []);
  const [f, s] = React.useState<LifeItem>({ name: '', category: '', price: '', boughtOn: todayISO(), endedOn: '', status: 'active', note: '' });

  const active = items.items.filter(i => i.status === 'active');
  const ended = items.items.filter(i => i.status !== 'active');
  const avgDays = average(items.items.map(i => usedDays(i)));

  function add() {
    if (!f.name || !f.boughtOn) return;
    items.add({ name: f.name, category: f.category || '', price: f.price || '', boughtOn: f.boughtOn, endedOn: f.endedOn || '', status: f.status, note: f.note || '' });
    s({ name: '', category: '', price: '', boughtOn: todayISO(), endedOn: '', status: 'active', note: '' });
  }

  function markEnded(id: string, type: 'ended'|'lost') {
    const d = todayISO();
    items.update(id, { status: type, endedOn: d });
  }

  function clearEnd(id: string) {
    items.update(id, { status: 'active', endedOn: '' });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Item Lifespan Tracker</h1>

      <Section title="Overview">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card title="Active items" value={String(active.length)} />
          <Card title="Ended / Lost" value={String(ended.length)} />
          <Card title="Average lifespan" value={`${avgDays.toFixed(0)} days`} />
        </div>
      </Section>

      <Section title="Add item">
        <div className="grid grid-cols-1 md:grid-cols-8 gap-2">
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Name</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Category</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={f.category||''} onChange={(e)=> s({ ...f, category: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Price (₹)</span>
            <input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.price||''} onChange={(e)=> s({ ...f, price: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Bought on</span>
            <input type="date" className="mt-1 w-full rounded-md border px-3 py-2" value={f.boughtOn} onChange={(e)=> s({ ...f, boughtOn: e.target.value })} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Note</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={f.note||''} onChange={(e)=> s({ ...f, note: e.target.value })} />
          </label>
          <div className="md:col-span-1 flex items-end">
            <button className="w-full rounded-md bg-black px-3 py-2 text-white" onClick={add}>Add</button>
          </div>
        </div>
      </Section>

      <Section title="Items">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Bought</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Used</th>
                <th className="py-2 pr-4">Timeline</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {items.items.map(it => {
                const days = usedDays(it);
                const end = it.endedOn ? new Date(it.endedOn) : null;
                const label = end ? `${days}d` : `${days}d (running)`;
                return (
                  <tr key={it.id} className="border-t align-top">
                    <td className="py-2 pr-4">{it.name}</td>
                    <td className="py-2 pr-4">{it.category || '—'}</td>
                    <td className="py-2 pr-4">{fmtDate(it.boughtOn)}</td>
                    <td className="py-2 pr-4">{statusLabel(it.status)}</td>
                    <td className="py-2 pr-4 tabular-nums">{label}</td>
                    <td className="py-2 pr-4">
                      <Timeline boughtOn={it.boughtOn} endedOn={it.endedOn} />
                    </td>
                    <td className="py-2 text-right">
                      {it.status === 'active' ? (
                        <div className="flex gap-2">
                          <button className="rounded-md border px-2 py-1" onClick={()=> markEnded(it.id, 'ended')}>Mark Ended</button>
                          <button className="rounded-md border px-2 py-1" onClick={()=> markEnded(it.id, 'lost')}>Mark Lost</button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button className="rounded-md border px-2 py-1" onClick={()=> clearEnd(it.id)}>Make Active</button>
                          <button className="text-red-600" onClick={()=> items.remove(it.id)}>Delete</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {items.items.length === 0 && (
                <tr>
                  <td className="py-2 pr-4 text-sm text-gray-500" colSpan={7}>No items yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <div className="text-sm text-gray-600">{title}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Timeline({ boughtOn, endedOn }: { boughtOn: string; endedOn?: string }) {
  const start = parseISO(boughtOn);
  const end = endedOn ? parseISO(endedOn) : new Date();
  const totalDays = Math.max(1, daysBetween(start, new Date()));
  const used = Math.max(0, daysBetween(start, end));
  const pct = Math.min(100, Math.round((used / totalDays) * 100));
  return (
    <div className="w-56 md:w-72">
      <div className="h-2 w-full rounded-full bg-gray-200">
        <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-gray-500">
        <span>{fmtDate(boughtOn)}</span>
        <span>{endedOn ? fmtDate(endedOn) : 'today'}</span>
      </div>
    </div>
  );
}

function statusLabel(s: LifeItem['status']) {
  if (s === 'active') return 'Active';
  if (s === 'ended') return 'Ended';
  return 'Lost';
}

function todayISO() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function parseISO(s: string) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date() : d;
}

function fmtDate(s: string) {
  try { return new Date(s).toLocaleDateString(); } catch { return s; }
}

function daysBetween(a: Date, b: Date) {
  const ms = 24*60*60*1000;
  const A = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const B = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.max(0, Math.floor((B - A) / ms));
}

function usedDays(it: LifeItem) {
  const start = parseISO(it.boughtOn);
  const end = it.endedOn ? parseISO(it.endedOn) : new Date();
  return daysBetween(start, end);
}

function average(list: number[]) {
  if (!list.length) return 0;
  return list.reduce((a,b)=>a+b,0)/list.length;
}
