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

export default function Purchases() {
  const goals = useLocalList<{ type: string; name: string; target: string; targetDate: string; saved: string }>('purch:goals', []);
  const housing = useLocalList<{ monthlyIncome: string; housingEmi: string }>('purch:housing', []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Major Purchase Planning</h1>

      <Section title="Goals (car/bike/flat/marriage)">
        <Form onAdd={goals.add} fields={[["type","Type"],["name","Name"],["target","Target (₹)"],["targetDate","Target date"],["saved","Saved (₹)"]]} />
        <Goals items={goals.items} onRemove={goals.remove} />
      </Section>

      <Section title="Threshold calculators">
        <Thresholds />
      </Section>

      <Section title="EMI Calculator">
        <EMI />
      </Section>

      <Section title="Housing ratio (front-end DTI)">
        <Form onAdd={housing.add} fields={[["monthlyIncome","Gross monthly income (₹)"],["housingEmi","Housing EMI (₹)"]]} />
        <Housing items={housing.items} onRemove={housing.remove} />
      </Section>
    </div>
  );
}

function Form({ onAdd, fields }: any) {
  const init = Object.fromEntries(fields.map((f: any) => [f[0], '']));
  const [form, setForm] = React.useState<any>(init);
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {fields.map((f: any) => (
          <Input key={f[0]} type={f[0].toLowerCase().includes('date') ? 'date' : 'text'} placeholder={f[1]} value={form[f[0]]} onChange={(v: any) => setForm({ ...form, [f[0]]: v })} />
        ))}
      </div>
      <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={() => { onAdd(form); setForm(init); }}>Add</button>
    </div>
  );
}

function Goals({ items, onRemove }: any) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-2 pr-4">Type</th>
            <th className="py-2 pr-4">Name</th>
            <th className="py-2 pr-4">Target</th>
            <th className="py-2 pr-4">Saved</th>
            <th className="py-2 pr-4">Target date</th>
            <th className="py-2 pr-4">Progress</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it: any) => {
            const target = parseFloat(it.target) || 0;
            const saved = parseFloat(it.saved) || 0;
            const pct = target ? Math.min(100, Math.round((saved / target) * 100)) : 0;
            return (
              <tr key={it.id} className="border-t">
                <td className="py-2 pr-4">{it.type}</td>
                <td className="py-2 pr-4">{it.name}</td>
                <td className="py-2 pr-4">{formatCurrency(target)}</td>
                <td className="py-2 pr-4">{formatCurrency(saved)}</td>
                <td className="py-2 pr-4">{it.targetDate}</td>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-40 rounded-full bg-gray-200">
                      <div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                </td>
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

function Thresholds() {
  return (
    <div className="text-sm text-gray-700 space-y-2">
      <div>20/4/10 rule for cars: 20% down payment, 4-year loan max, total car costs ≤ 10% of gross income.</div>
      <div>Home affordability: 3–5× annual income; aim for 20% down payment.</div>
    </div>
  );
}

function EMI() {
  const [p, setP] = React.useState('1000000');
  const [r, setR] = React.useState('9');
  const [y, setY] = React.useState('5');
  const principal = parseFloat(p) || 0;
  const monthlyR = (parseFloat(r) || 0) / 1200;
  const n = Math.max(0, (parseFloat(y) || 0) * 12);
  const emi = monthlyR === 0 ? (principal / Math.max(1, n)) : (principal * monthlyR * Math.pow(1 + monthlyR, n)) / (Math.pow(1 + monthlyR, n) - 1);
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      <Input placeholder="Principal (₹)" value={p} onChange={setP} />
      <Input placeholder="Interest % (annual)" value={r} onChange={setR} />
      <Input placeholder="Years" value={y} onChange={setY} />
      <div className="flex items-center">Monthly EMI: <span className="ml-2 font-medium">{formatCurrency(emi)}</span></div>
    </div>
  );
}

function Housing({ items, onRemove }: any) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-2 pr-4">Gross monthly income</th>
            <th className="py-2 pr-4">Housing EMI</th>
            <th className="py-2 pr-4">Housing ratio</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it: any) => {
            const inc = parseFloat(it.monthlyIncome) || 0;
            const emi = parseFloat(it.housingEmi) || 0;
            const ratio = inc ? Math.round((emi / inc) * 100) : 0;
            return (
              <tr key={it.id} className="border-t">
                <td className="py-2 pr-4">{formatCurrency(inc)}</td>
                <td className="py-2 pr-4">{formatCurrency(emi)}</td>
                <td className="py-2 pr-4">{ratio}%</td>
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

