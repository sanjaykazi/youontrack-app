import React from 'react';
import { useLocalList } from '../lib/hooks';
import { computeFinance, FinanceInput, formatCurrency, percent } from '../lib/finance';

export default function Ratios() {
  // Minimal finance data capture for ratios (current month)
  const [form, setForm] = React.useState<FinanceInput>({
    grossIncomeMonthly: 0,
    netIncomeMonthly: 0,
    essentialExpensesMonthly: 0,
    discretionaryExpensesMonthly: 0,
    debtPaymentsMonthly: 0,
    liquidSavings: 0,
    targetEmergencyFundMonths: 6,
    targetSavingsRatePct: 20,
  });

  const c = computeFinance(form);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Ratios & Goals</h1>
      <p className="text-gray-600">Automated ratios based on your salary and expenses.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-lg border p-4">
          <h2 className="font-medium">Inputs (current month)</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Field label="Gross income" value={form.grossIncomeMonthly} onChange={(v) => setForm({ ...form, grossIncomeMonthly: v })} />
            <Field label="Net income" value={form.netIncomeMonthly} onChange={(v) => setForm({ ...form, netIncomeMonthly: v })} />
            <Field label="Essential expenses" value={form.essentialExpensesMonthly} onChange={(v) => setForm({ ...form, essentialExpensesMonthly: v })} />
            <Field label="Discretionary expenses" value={form.discretionaryExpensesMonthly} onChange={(v) => setForm({ ...form, discretionaryExpensesMonthly: v })} />
            <Field label="Debt payments (EMIs)" value={form.debtPaymentsMonthly} onChange={(v) => setForm({ ...form, debtPaymentsMonthly: v })} />
            <Field label="Liquid savings" value={form.liquidSavings} onChange={(v) => setForm({ ...form, liquidSavings: v })} />
          </div>
        </section>

        <section className="rounded-lg border p-4">
          <h2 className="font-medium">Ratios</h2>
          <div className="mt-3 space-y-2 text-sm">
            <Row label="Savings rate" value={`${percent(c.savingsRate).toFixed(0)}%`} />
            <Row label="Expense ratio" value={`${percent(c.expenseRatio).toFixed(0)}%`} />
            <Row label="DTI (gross)" value={c.dtiGross != null ? `${percent(c.dtiGross).toFixed(0)}%` : '—'} />
            <Row label="DTI (net)" value={`${percent(c.dtiNet).toFixed(0)}%`} />
            <Row label="Emergency fund coverage" value={`${c.emergencyFundMonthsCovered.toFixed(1)} months`} />
          </div>
        </section>
      </div>

      <section className="rounded-lg border p-4">
        <h2 className="font-medium">Recommendations</h2>
        <ul className="mt-3 list-disc pl-5 text-sm text-gray-700 space-y-1">
          <li>Target emergency fund: {formatCurrency((form.essentialExpensesMonthly + form.discretionaryExpensesMonthly) * form.targetEmergencyFundMonths)}</li>
          <li>Suggested monthly top-up (12m): {formatCurrency(c.monthlyTopUpForEmergencyFundIn12M)}</li>
          <li>Consider keeping housing EMIs under 30% of gross income.</li>
          <li>Increase savings rate to at least {form.targetSavingsRatePct}% if below target.</li>
        </ul>
      </section>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className="text-sm text-gray-700">{label}</span>
      <input type="number" value={value} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} className="mt-1 w-full rounded-md border px-3 py-2" />
    </label>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

