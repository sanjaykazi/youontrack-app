import React from 'react';
import { useLocalList, useLocalState } from '../lib/hooks';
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

export default function FinanceTracker() {
  const income = useLocalList<{ date: string; source: string; amount: string }>('fin:income', []);
  const expense = useLocalList<{ date: string; amount: string; category: string; mode: string; repeat: string; notes: string }>('fin:expense', []);
  const budget = useLocalList<{ month: string; category: string; planned: string }>('fin:budget', []);
  const debt = useLocalList<{ type: string; principal: string; interest: string; due: string; emi: string }>('fin:debt', []);
  const invest = useLocalList<{ class: string; instrument: string; amount: string; value: string; returnPct: string }>('fin:invest', []);
  const insurance = useLocalList<{ type: string; premium: string; renewal: string }>('fin:insurance', []);
  const nets = useLocalList<{ date: string; assets: string; liabilities: string }>('fin:net', []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Finance Tracker</h1>

      <Section title="Income">
        <Form onAdd={income.add} fields={[['date','Date & time'],['source','Source'],['amount','Amount (₹)']]} />
        <List items={income.items} onRemove={income.remove} fields={["date","source","amount"]} />
      </Section>

      <Section title="Expenses">
        <Form onAdd={expense.add} fields={[["date","Date & time"],["amount","Amount (₹)"],["category","Category"],["mode","Payment mode"],["repeat","Repeat"],["notes","Notes"]]} />
        <List items={expense.items} onRemove={expense.remove} fields={["date","amount","category","mode","repeat","notes"]} />
      </Section>

      <Section title="Budget (planned vs actual)">
        <Form onAdd={budget.add} fields={[["month","Month (YYYY-MM)"],["category","Category"],["planned","Planned (₹)"]]} />
        <BudgetProgress budget={budget.items} expenses={expense.items} />
      </Section>

      <Section title="Debts">
        <Form onAdd={debt.add} fields={[["type","Type"],["principal","Principal (₹)"],["interest","Interest %"],["due","Due date"],["emi","EMI (₹)"]]} />
        <List items={debt.items} onRemove={debt.remove} fields={["type","principal","interest","due","emi"]} highlightFields={["principal","emi"]} highlightClass="text-red-600 tabular-nums" />
      </Section>

      <Section title="Investments">
        <Form onAdd={invest.add} fields={[["class","Asset class"],["instrument","Instrument"],["amount","Amount (₹)"],["value","Current value (₹)"],["returnPct","Return %"]]} />
        <List items={invest.items} onRemove={invest.remove} fields={["class","instrument","amount","value","returnPct"]} />
      </Section>

      <Section title="Insurance">
        <Form onAdd={insurance.add} fields={[["type","Type"],["premium","Premium (₹)"],["renewal","Renewal date"]]} />
        <List items={insurance.items} onRemove={insurance.remove} fields={["type","premium","renewal"]} />
      </Section>

      <Section title="Net Worth Snapshots">
        <Form onAdd={nets.add} fields={[["date","Date"],["assets","Assets (₹)"],["liabilities","Liabilities (₹)"]]} />
        <NetWorth items={nets.items} onRemove={nets.remove} />
      </Section>
    </div>
  );
}

function Form({ onAdd, fields }: any) {
  const init = Object.fromEntries(fields.map((f: any) => [f[0], '']));
  const [form, setForm] = React.useState<any>(init);
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
        {fields.map((f: any) => (
          <Input key={f[0]} type={f[0].toLowerCase().includes('date') || f[0] === 'month' ? (f[0] === 'month' ? 'month' : 'date') : 'text'} placeholder={f[1]} value={form[f[0]]} onChange={(v: any) => setForm({ ...form, [f[0]]: v })} />
        ))}
      </div>
      <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(form); setForm(init); }}>Add</button>
    </div>
  );
}

function List({ items, onRemove, fields, highlightFields = [], highlightClass = '' }: any) {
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
              {fields.map((f: string) => {
                const isHL = (highlightFields || []).includes(f);
                return (
                  <td key={f} className={`py-2 pr-4 ${isHL ? highlightClass : ''}`}>{it[f]}</td>
                );
              })}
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

function BudgetProgress({ budget, expenses }: any) {
  const byCat: Record<string, number> = {};
  for (const e of expenses) {
    const amt = parseFloat(e.amount) || 0;
    const cat = e.category || 'General';
    byCat[cat] = (byCat[cat] || 0) + amt;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-2 pr-4">Category</th>
            <th className="py-2 pr-4">Planned</th>
            <th className="py-2 pr-4">Actual</th>
          </tr>
        </thead>
        <tbody>
          {budget.map((b: any) => {
            const actual = byCat[b.category] || 0;
            const planned = parseFloat(b.planned) || 0;
            const pct = planned ? Math.min(100, Math.round((actual / planned) * 100)) : 0;
            return (
              <tr key={b.id} className="border-t">
                <td className="py-2 pr-4">{b.category}</td>
                <td className="py-2 pr-4">{formatCurrency(planned)}</td>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-40 rounded-full bg-gray-200">
                      <div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="tabular-nums">{formatCurrency(actual)} ({pct}%)</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function NetWorth({ items, onRemove }: any) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-2 pr-4">Date</th>
            <th className="py-2 pr-4">Assets</th>
            <th className="py-2 pr-4">Liabilities</th>
            <th className="py-2 pr-4">Net Worth</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it: any) => {
            const assets = parseFloat(it.assets) || 0;
            const liabilities = parseFloat(it.liabilities) || 0;
            const net = assets - liabilities;
            return (
              <tr key={it.id} className="border-t">
                <td className="py-2 pr-4">{it.date}</td>
                <td className="py-2 pr-4">{formatCurrency(assets)}</td>
                <td className="py-2 pr-4">{formatCurrency(liabilities)}</td>
                <td className="py-2 pr-4">{formatCurrency(net)}</td>
                <td className="py-2 text-right">
                  <button className="text-red-600" onClick={() => onRemove(it.id)}>Delete</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

