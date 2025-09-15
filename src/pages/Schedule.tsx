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

type Event = { when: string; title: string; durationMin: string; location: string; notes: string; tags: string; done: boolean };

export default function Schedule() {
  const events = useLocalList<Event>('sched:events', []);
  const [form, setForm] = React.useState<Event>({ when: nowLocalDateTime(), title: '', durationMin: '', location: '', notes: '', tags: '', done: false });
  const [q, setQ] = React.useState('');

  const nowIso = new Date().toISOString();
  const upcoming = events.items
    .filter((e) => !e.done && (e.when || '') >= nowIso)
    .sort((a, b) => (a.when || '').localeCompare(b.when || ''))
    .filter((e) => filterEvent(e, q));

  const past = events.items
    .filter((e) => (e.done || (e.when || '') < nowIso))
    .sort((a, b) => (b.when || '').localeCompare(a.when || ''))
    .filter((e) => filterEvent(e, q));

  function save() {
    if (!form.title.trim()) return;
    events.add(form);
    setForm({ when: nowLocalDateTime(), title: '', durationMin: '', location: '', notes: '', tags: '', done: false });
  }

  function toggleDone(id: string) {
    const it = events.items.find((e) => e.id === id);
    if (!it) return;
    events.update(id, { done: !it.done });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Event Scheduler</h1>

      <Section title="Add Event">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">When</span>
            <input type="datetime-local" className="mt-1 w-full rounded-md border px-3 py-2" value={form.when} onChange={(e)=> setForm({ ...form, when: e.target.value })} />
          </label>
          <label className="block md:col-span-4">
            <span className="text-sm text-gray-700">Title</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={form.title} onChange={(e)=> setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-700">Duration (min)</span>
            <input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={form.durationMin} onChange={(e)=> setForm({ ...form, durationMin: e.target.value })} />
          </label>
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Location</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" value={form.location} onChange={(e)=> setForm({ ...form, location: e.target.value })} />
          </label>
          <label className="block md:col-span-3">
            <span className="text-sm text-gray-700">Tags</span>
            <input className="mt-1 w-full rounded-md border px-3 py-2" placeholder="comma, separated, tags" value={form.tags} onChange={(e)=> setForm({ ...form, tags: e.target.value })} />
          </label>
          <label className="block md:col-span-6">
            <span className="text-sm text-gray-700">Notes</span>
            <textarea className="mt-1 w-full rounded-md border px-3 py-2 h-24" value={form.notes} onChange={(e)=> setForm({ ...form, notes: e.target.value })} />
          </label>
        </div>
        <div className="mt-2 flex gap-2">
          <button className="rounded-md bg-black px-3 py-2 text-white" onClick={save}>Save</button>
          <button className="rounded-md border px-3 py-2" onClick={()=> setForm({ when: nowLocalDateTime(), title: '', durationMin: '', location: '', notes: '', tags: '', done: false })}>Clear</button>
        </div>
      </Section>

      <Section title="Search">
        <input className="w-full rounded-md border px-3 py-2" placeholder="Search title, tags, location" value={q} onChange={(e)=> setQ(e.target.value)} />
      </Section>

      <Section title="Upcoming">
        <AgendaList items={upcoming} onToggle={toggleDone} onRemove={events.remove} />
      </Section>

      <Section title="Done / Past">
        <AgendaList items={past} onToggle={toggleDone} onRemove={events.remove} />
      </Section>
    </div>
  );
}

function AgendaList({ items, onToggle, onRemove }: { items: (Event & { id: string })[]; onToggle: (id: string) => void; onRemove: (id: string) => void }) {
  return (
    <div className="space-y-2">
      {items.map((it) => (
        <div key={it.id} className="rounded-md border p-3 flex items-start justify-between gap-3">
          <div className="min-w-52">
            <div className="text-sm text-gray-500">{fmtDateTime(it.when)}</div>
            <div className="text-xs text-gray-500">{it.durationMin ? `${it.durationMin} min` : ''}</div>
          </div>
          <div className="flex-1">
            <div className="font-medium">{it.title}</div>
            <div className="text-sm text-gray-600">{it.location}</div>
            <div className="mt-1 text-sm text-gray-700 whitespace-pre-line">{it.notes}</div>
            <div className="mt-1 text-xs text-gray-500">{it.tags}</div>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm flex items-center gap-1"><input type="checkbox" checked={Boolean(it.done)} onChange={()=> onToggle(it.id)} /> Done</label>
            <button className="text-red-600 text-sm" onClick={()=> onRemove(it.id)}>Delete</button>
          </div>
        </div>
      ))}
      {items.length === 0 && <div className="text-sm text-gray-500">Nothing here</div>}
    </div>
  );
}

function filterEvent(e: Event, q: string) {
  if (!q) return true;
  const s = q.toLowerCase();
  return [e.title, e.tags, e.location, e.notes].some((v) => (v || '').toLowerCase().includes(s));
}

function nowLocalDateTime() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtDateTime(x: string) {
  try {
    const d = new Date(x);
    return d.toLocaleString();
  } catch {
    return x;
  }
}
