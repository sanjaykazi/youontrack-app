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

function Input({ type = 'text', placeholder, value, onChange }: any) {
  return (
    <input type={type} className="w-full rounded-md border px-3 py-2" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

export default function LearningHabits() {
  const books = useLocalList<{ title: string; author: string; timeframe: string; notes: string }>('learn:books', []);
  const courses = useLocalList<{ name: string; platform: string; progress: string; certificate: string }>('learn:courses', []);
  const journal = useLocalList<{ date: string; text: string; tags: string }>('learn:journal', []);
  const habits = useLocalList<{ name: string; frequency: string; streak: string; success: string }>('learn:habits', []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Learning & Habits</h1>

      <Section title="Books">
        <Form onAdd={books.add} fields={[["title","Title"],["author","Author"],["timeframe","Timeframe"],["notes","Notes"]]} />
        <List items={books.items} onRemove={books.remove} fields={["title","author","timeframe","notes"]} />
      </Section>

      <Section title="Courses/Skills">
        <Form onAdd={courses.add} fields={[["name","Name"],["platform","Platform"],["progress","Progress %"],["certificate","Certificate URL"]]} />
        <List items={courses.items} onRemove={courses.remove} fields={["name","platform","progress","certificate"]} />
      </Section>

      <Section title="Daily journal">
        <Form onAdd={journal.add} fields={[["date","Date"],["text","Entry"],["tags","Tags"]]} />
        <List items={journal.items} onRemove={journal.remove} fields={["date","text","tags"]} />
      </Section>

      <Section title="Habit tracker">
        <Form onAdd={habits.add} fields={[["name","Habit"],["frequency","Frequency"],["streak","Streak"],["success","Success %"]]} />
        <List items={habits.items} onRemove={habits.remove} fields={["name","frequency","streak","success"]} />
      </Section>
    </div>
  );
}

function Form({ onAdd, fields }: any) {
  const init = Object.fromEntries(fields.map((f: any) => [f[0], '']));
  const [form, setForm] = React.useState<any>(init);
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {fields.map((f: any) => (
          <Input key={f[0]} type={f[0].toLowerCase().includes('date') ? 'datetime-local' : 'text'} placeholder={f[1]} value={form[f[0]]} onChange={(v: any) => setForm({ ...form, [f[0]]: v })} />
        ))}
      </div>
      <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(form); setForm(init); }}>Add</button>
    </div>
  );
}

function List({ items, onRemove, fields }: any) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            {fields.map((f: string) => (<th key={f} className="py-2 pr-4 capitalize">{f}</th>))}
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it: any) => (
            <tr key={it.id} className="border-t">
              {fields.map((f: string) => (<td key={f} className="py-2 pr-4">{it[f]}</td>))}
              <td className="py-2 text-right">
                <button className="text-red-600" onClick={() => onRemove(it.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

