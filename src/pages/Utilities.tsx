import React from 'react';
import { useLocalList } from '../lib/hooks';
import { formatCurrency } from '../lib/finance';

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

export default function Utilities() {
  const bills = useLocalList<{ title: string; amount: string; due: string }>('util:bills', []);
  const dates = useLocalList<{ title: string; date: string; notes: string }>('util:dates', []);
  const contacts = useLocalList<{ name: string; phone: string; relation: string }>('util:contacts', []);
  const travel = useLocalList<{ date: string; place: string; notes: string }>('util:travel', []);
  const docs = useLocalList<{ title: string; url: string; tags: string; reminder: string }>('util:docs', []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Utilities</h1>

      <Section title="Bills & Subscriptions">
        <Form onAdd={bills.add} fields={[["title","Title"],["amount","Amount (₹)"],["due","Due date"]]} />
        <List items={bills.items} onRemove={bills.remove} fields={["title","amount","due"]} currencyFields={["amount"]} />
      </Section>

      <Section title="Important dates">
        <Form onAdd={dates.add} fields={[["title","Title"],["date","Date"],["notes","Notes"]]} />
        <List items={dates.items} onRemove={dates.remove} fields={["title","date","notes"]} />
      </Section>

      <Section title="Emergency contacts">
        <Form onAdd={contacts.add} fields={[["name","Name"],["phone","Phone"],["relation","Relation"]]} />
        <List items={contacts.items} onRemove={contacts.remove} fields={["name","phone","relation"]} />
      </Section>

      <Section title="Travel logs">
        <Form onAdd={travel.add} fields={[["date","Date"],["place","Place"],["notes","Notes"]]} />
        <List items={travel.items} onRemove={travel.remove} fields={["date","place","notes"]} />
      </Section>

      <Section title="Documents & reminders">
        <Form onAdd={docs.add} fields={[["title","Title"],["url","File URL"],["tags","Tags"],["reminder","Reminder date"]]} />
        <List items={docs.items} onRemove={docs.remove} fields={["title","url","tags","reminder"]} />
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
          <Input key={f[0]} type={f[0].toLowerCase().includes('date') ? 'date' : 'text'} placeholder={f[1]} value={form[f[0]]} onChange={(v: any) => setForm({ ...form, [f[0]]: v })} />
        ))}
      </div>
      <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(form); setForm(init); }}>Add</button>
    </div>
  );
}

function List({ items, onRemove, fields, currencyFields = [] as string[] }: any) {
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
              {fields.map((f: string) => (
                <td key={f} className="py-2 pr-4">
                  {currencyFields.includes(f) ? formatCurrency(parseFloat(it[f]) || 0) : it[f]}
                </td>
              ))}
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

