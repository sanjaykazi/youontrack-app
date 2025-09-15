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

export default function Journal() {
  const journal = useLocalList<{ date: string; text: string; tags: string }>('learn:journal', []);
  const [entry, setEntry] = React.useState({ date: nowLocalDateTime(), text: '', tags: '' });
  const [q, setQ] = React.useState('');

  const items = journal.items
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .filter((it) =>
      [it.text, it.tags, it.date].some((v) => (v || '').toLowerCase().includes(q.toLowerCase()))
    );

  function save() {
    if (!entry.text.trim()) return;
    journal.add(entry);
    setEntry({ date: nowLocalDateTime(), text: '', tags: '' });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Daily Journal</h1>

      <Section title="New Entry">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <label className="block md:col-span-2">
            <span className="text-sm text-gray-700">Date & time</span>
            <input
              type="datetime-local"
              className="mt-1 w-full rounded-md border px-3 py-2"
              value={entry.date}
              onChange={(e) => setEntry({ ...entry, date: e.target.value })}
            />
          </label>
          <label className="block md:col-span-4">
            <span className="text-sm text-gray-700">Tags</span>
            <input
              className="mt-1 w-full rounded-md border px-3 py-2"
              placeholder="comma, separated, tags"
              value={entry.tags}
              onChange={(e) => setEntry({ ...entry, tags: e.target.value })}
            />
          </label>
          <label className="block md:col-span-6">
            <span className="text-sm text-gray-700">Entry</span>
            <textarea
              className="mt-1 w-full rounded-md border px-3 py-2 h-32"
              placeholder="How was your day?"
              value={entry.text}
              onChange={(e) => setEntry({ ...entry, text: e.target.value })}
            />
          </label>
        </div>
        <div className="mt-2 flex gap-2">
          <button className="rounded-md bg-black px-3 py-2 text-white" onClick={save}>Save</button>
          <button className="rounded-md border px-3 py-2" onClick={() => setEntry({ date: nowLocalDateTime(), text: '', tags: '' })}>Clear</button>
        </div>
      </Section>

      <Section title="Search">
        <input
          className="w-full rounded-md border px-3 py-2"
          placeholder="Search entries by text, tags, or date"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </Section>

      <Section title="Entries">
        <div className="space-y-3">
          {items.map((it) => (
            <article key={it.id} className="rounded-md border p-3">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500">{fmtDateTime(it.date)}</div>
                <div className="text-xs text-gray-500">{it.tags}</div>
              </div>
              <div className="mt-2 whitespace-pre-line">{it.text}</div>
              <div className="mt-2 text-right">
                <button className="text-red-600 text-sm" onClick={() => journal.remove(it.id)}>Delete</button>
              </div>
            </article>
          ))}
          {items.length === 0 && <div className="text-sm text-gray-500">No entries yet</div>}
        </div>
      </Section>
    </div>
  );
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
