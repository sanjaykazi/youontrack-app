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

type Loan = {
  name: string;
  type: 'Loan' | 'Mortgage' | 'Credit Card' | 'Other';
  principal: string;
  annualRatePct: string;
  tenureMonths: string;
  startMonth: string; // YYYY-MM
  dueDay: string; // 1-28 safe
  emi: string; // optional; if empty compute from amortization
  note?: string;
};

export default function LoanEMI() {
  const loans = useLocalList<Loan>('loan:list', []);

  function add(l: Loan) { loans.add(l); }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Loan EMI Tracker</h1>

      <Section title="Add loan">
        <LoanForm onAdd={add} />
      </Section>

      <Section title="My loans">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Principal</th>
                <th className="py-2 pr-4">Rate</th>
                <th className="py-2 pr-4">Tenure</th>
                <th className="py-2 pr-4">EMI</th>
                <th className="py-2 pr-4">Outstanding</th>
                <th className="py-2 pr-4">Next due</th>
                <th className="py-2 pr-4">Note</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {loans.items.map((l) => {
                const emi = computeEmi(l);
                const outstanding = computeOutstanding(l);
                return (
                  <tr key={l.id} className="border-t">
                    <td className="py-2 pr-4">{l.name}</td>
                    <td className="py-2 pr-4">{l.type}</td>
                    <td className="py-2 pr-4">{formatCurrency(parseFloat(l.principal||'0')||0)}</td>
                    <td className="py-2 pr-4">{(parseFloat(l.annualRatePct||'0')||0)}%</td>
                    <td className="py-2 pr-4">{parseInt(l.tenureMonths||'0')||0} mo</td>
                    <td className="py-2 pr-4 text-red-600 tabular-nums">{formatCurrency(emi)}</td>
                    <td className="py-2 pr-4 text-red-600 tabular-nums">{formatCurrency(outstanding)}</td>
                    <td className="py-2 pr-4">{nextDueDate(l)}</td>
                    <td className="py-2 pr-4">{l.note||''}</td>
                    <td className="py-2 text-right"><button className="text-red-600" onClick={()=> loans.remove(l.id)}>Delete</button></td>
                  </tr>
                );
              })}
              {loans.items.length === 0 && (
                <tr><td className="py-2 pr-4 text-sm text-gray-500" colSpan={10}>No loans yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function LoanForm({ onAdd }: { onAdd: (l: Loan) => void }) {
  const [f, s] = React.useState<Loan>({ name: '', type: 'Loan', principal: '', annualRatePct: '', tenureMonths: '', startMonth: new Date().toISOString().slice(0,7), dueDay: '5', emi: '', note: '' });
  return (
    <div className="grid grid-cols-1 md:grid-cols-8 gap-2">
      <label className="block md:col-span-2"><span className="text-sm text-gray-700">Name</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.name} onChange={(e)=> s({ ...f, name: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Type</span>
        <select className="mt-1 w-full rounded-md border px-3 py-2" value={f.type} onChange={(e)=> s({ ...f, type: e.target.value as any })}>
          <option>Loan</option>
          <option>Mortgage</option>
          <option>Credit Card</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block"><span className="text-sm text-gray-700">Principal (₹)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.principal} onChange={(e)=> s({ ...f, principal: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Rate (% p.a.)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.annualRatePct} onChange={(e)=> s({ ...f, annualRatePct: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Tenure (months)</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.tenureMonths} onChange={(e)=> s({ ...f, tenureMonths: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Start (YYYY-MM)</span><input type="month" className="mt-1 w-full rounded-md border px-3 py-2" value={f.startMonth} onChange={(e)=> s({ ...f, startMonth: e.target.value })} /></label>
      <label className="block"><span className="text-sm text-gray-700">Due day</span><input type="number" min={1} max={28} className="mt-1 w-full rounded-md border px-3 py-2" value={f.dueDay} onChange={(e)=> s({ ...f, dueDay: e.target.value })} /></label>
      <label className="block md:col-span-2"><span className="text-sm text-gray-700">EMI (₹) optional</span><input type="number" className="mt-1 w-full rounded-md border px-3 py-2" value={f.emi} onChange={(e)=> s({ ...f, emi: e.target.value })} /></label>
      <label className="block md:col-span-3"><span className="text-sm text-gray-700">Note</span><input className="mt-1 w-full rounded-md border px-3 py-2" value={f.note||''} onChange={(e)=> s({ ...f, note: e.target.value })} /></label>
      <div className="md:col-span-8">
        <button className="mt-2 rounded-md bg-black px-3 py-2 text-white" onClick={()=> { if (!f.name || !f.principal || !f.tenureMonths) return; onAdd(f); s({ name: '', type: 'Loan', principal: '', annualRatePct: '', tenureMonths: '', startMonth: new Date().toISOString().slice(0,7), dueDay: '5', emi: '', note: '' }); }}>Add</button>
      </div>
    </div>
  );
}

function computeEmi(l: Loan) {
  const P = parseFloat(l.principal || '0') || 0;
  const n = Math.max(1, parseInt(l.tenureMonths || '0') || 0);
  const r = Math.max(0, parseFloat(l.annualRatePct || '0') || 0) / 100 / 12;
  if (!P || !n) return 0;
  if (!r) return P / n;
  const pow = Math.pow(1 + r, n);
  return P * r * pow / (pow - 1);
}

function computeOutstanding(l: Loan) {
  const P = parseFloat(l.principal || '0') || 0;
  const n = Math.max(1, parseInt(l.tenureMonths || '0') || 0);
  const rAnnual = Math.max(0, parseFloat(l.annualRatePct || '0') || 0) / 100;
  const i = rAnnual / 12;
  const start = parseYYYYMM(l.startMonth || new Date().toISOString().slice(0,7));
  const k = Math.max(0, Math.min(n, monthsBetween(start, new Date())));
  if (P <= 0) return 0;
  if (i === 0) {
    return Math.max(0, P * (1 - k / n));
  }
  const pow = Math.pow(1 + i, n);
  const powk = Math.pow(1 + i, k);
  const rem = P * (pow - powk) / (pow - 1);
  return Math.max(0, rem);
}

function nextDueDate(l: Loan) {
  try {
    const dueDay = Math.max(1, Math.min(28, parseInt(l.dueDay || '5')));
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), dueDay);
    return toISODate(d);
  } catch { return ''; }
}

function monthsBetween(a: Date, b: Date) {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() ? 1 : 0);
}

function parseYYYYMM(s: string) {
  const [y, m] = s.split('-').map((x) => parseInt(x));
  return new Date(y, (m || 1) - 1, 1);
}

function toISODate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

