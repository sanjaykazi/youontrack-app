import React from 'react';
import { computeFinance, FinanceInput, formatCurrency, formatINRShort, percent } from '../lib/finance';

function useLocalState<T>(key: string, initial: T) {
  const [state, setState] = React.useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  React.useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState] as const;
}

function NumberField({ label, value, onChange, suffix, min = 0, hint }: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  suffix?: string;
  min?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm text-gray-700">{label}</span>
      <div className="mt-1 flex items-center rounded-md border px-3 py-2">
        <input
          type="number"
          inputMode="decimal"
          className="w-full outline-none"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        />
        {suffix ? <span className="ml-2 text-gray-500 text-sm">{suffix}</span> : null}
      </div>
      {hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
    </label>
  );
}

function Progress({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-2 w-full rounded-full bg-gray-200 ${className ?? ''}`}>
      <div className="h-2 rounded-full bg-black" style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function Plan() {
  const [form, setForm] = useLocalState<FinanceInput>('youontrack:plan', {
    grossIncomeMonthly: 0,
    netIncomeMonthly: 100000,
    essentialExpensesMonthly: 50000,
    discretionaryExpensesMonthly: 20000,
    debtPaymentsMonthly: 0,
    liquidSavings: 100000,
    targetEmergencyFundMonths: 6,
    targetSavingsRatePct: 20,
  });
  const [period, setPeriod] = useLocalState<'monthly' | 'annual'>('youontrack:plan:period', 'monthly');

  const toMonthly = (v: number) => (period === 'annual' ? v / 12 : v);
  const monthlyInput: FinanceInput = {
    grossIncomeMonthly: toMonthly(form.grossIncomeMonthly),
    netIncomeMonthly: toMonthly(form.netIncomeMonthly),
    essentialExpensesMonthly: toMonthly(form.essentialExpensesMonthly),
    discretionaryExpensesMonthly: toMonthly(form.discretionaryExpensesMonthly),
    debtPaymentsMonthly: toMonthly(form.debtPaymentsMonthly),
    liquidSavings: form.liquidSavings,
    targetEmergencyFundMonths: form.targetEmergencyFundMonths,
    targetSavingsRatePct: form.targetSavingsRatePct,
  };

  const c = computeFinance(monthlyInput);

  function set<K extends keyof FinanceInput>(key: K, value: FinanceInput[K]) {
    setForm({ ...form, [key]: value });
  }

  const savingsRatePct = percent(c.savingsRate);
  const expenseRatioPct = percent(c.expenseRatio);
  const dtiGrossPct = c.dtiGross != null ? percent(c.dtiGross) : null;
  const dtiNetPct = percent(c.dtiNet);

  const efCoverage = c.emergencyFundMonthsCovered;
  const efTarget = form.targetEmergencyFundMonths;
  const efProgressPct = Math.min(100, (efCoverage / Math.max(1, efTarget)) * 100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Plan</h1>
          <p className="mt-2 text-gray-600">Enter your numbers. We’ll compute key ratios and progress towards your goals.</p>
        </div>
        <div className="text-sm">
          <div className="inline-flex rounded-md border p-1">
            <button
              className={`px-3 py-1 rounded ${period === 'monthly' ? 'bg-black text-white' : ''}`}
              onClick={() => setPeriod('monthly')}
            >
              Monthly
            </button>
            <button
              className={`px-3 py-1 rounded ${period === 'annual' ? 'bg-black text-white' : ''}`}
              onClick={() => setPeriod('annual')}
            >
              Annual
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <NumberField label={`Gross income (${period === 'annual' ? 'per year' : 'per month'})`} value={form.grossIncomeMonthly} onChange={(v) => set('grossIncomeMonthly', v)} suffix="₹" hint={`${formatCurrency(form.grossIncomeMonthly)} (${formatINRShort(form.grossIncomeMonthly)})`} />
          <NumberField label={`Net income (${period === 'annual' ? 'per year' : 'per month'})`} value={form.netIncomeMonthly} onChange={(v) => set('netIncomeMonthly', v)} suffix="₹" hint={`After tax, EPF/ESI deductions • ${formatCurrency(form.netIncomeMonthly)} (${formatINRShort(form.netIncomeMonthly)})`} />
          <NumberField label={`Essential expenses (${period === 'annual' ? 'per year' : 'per month'})`} value={form.essentialExpensesMonthly} onChange={(v) => set('essentialExpensesMonthly', v)} suffix="₹" hint={`${formatCurrency(form.essentialExpensesMonthly)} (${formatINRShort(form.essentialExpensesMonthly)})`} />
          <NumberField label={`Discretionary expenses (${period === 'annual' ? 'per year' : 'per month'})`} value={form.discretionaryExpensesMonthly} onChange={(v) => set('discretionaryExpensesMonthly', v)} suffix="₹" hint={`${formatCurrency(form.discretionaryExpensesMonthly)} (${formatINRShort(form.discretionaryExpensesMonthly)})`} />
          <NumberField label={`Debt payments (EMIs) (${period === 'annual' ? 'per year' : 'per month'})`} value={form.debtPaymentsMonthly} onChange={(v) => set('debtPaymentsMonthly', v)} suffix="₹" hint={`${formatCurrency(form.debtPaymentsMonthly)} (${formatINRShort(form.debtPaymentsMonthly)})`} />
          <NumberField label="Liquid savings (cash)" value={form.liquidSavings} onChange={(v) => set('liquidSavings', v)} suffix="₹" hint={`${formatCurrency(form.liquidSavings)} (${formatINRShort(form.liquidSavings)})`} />
          <NumberField label="Target emergency fund (months)" value={form.targetEmergencyFundMonths} onChange={(v) => set('targetEmergencyFundMonths', v)} />
          <NumberField label="Target savings rate (%)" value={form.targetSavingsRatePct} onChange={(v) => set('targetSavingsRatePct', v)} suffix="%" />
        </div>

        <div className="space-y-6">
          <section className="rounded-lg border p-4">
            <h2 className="font-medium">Ratios</h2>
            <div className="mt-3 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span>Savings rate</span>
                <span className="tabular-nums">{savingsRatePct.toFixed(0)}%</span>
              </div>
              <Progress value={savingsRatePct} />

              <div className="flex items-center justify-between">
                <span>Expense ratio</span>
                <span className="tabular-nums">{expenseRatioPct.toFixed(0)}%</span>
              </div>
              <Progress value={expenseRatioPct} />

              <div className="flex items-center justify-between">
                <span>DTI (gross)</span>
                <span className="tabular-nums">{dtiGrossPct != null ? `${dtiGrossPct.toFixed(0)}%` : '—'}</span>
              </div>
              <Progress value={dtiGrossPct ?? 0} />

              <div className="flex items-center justify-between">
                <span>DTI (net)</span>
                <span className="tabular-nums">{dtiNetPct.toFixed(0)}%</span>
              </div>
              <Progress value={dtiNetPct} />
            </div>
          </section>

          <section className="rounded-lg border p-4">
            <h2 className="font-medium">Emergency fund</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span>Coverage</span>
                <span className="tabular-nums">{efCoverage.toFixed(1)} / {efTarget} months</span>
              </div>
              <Progress value={efProgressPct} />
              <div className="flex items-center justify-between">
                <span>Gap</span>
                <span className="tabular-nums">{formatCurrency(c.emergencyFundGap)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Monthly top-up (12m)</span>
                <span className="tabular-nums">{formatCurrency(c.monthlyTopUpForEmergencyFundIn12M)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border p-4">
            <h2 className="font-medium">50/30/20 breakdown</h2>
            <div className="mt-3 space-y-2 text-sm">
              <Row label="Needs" value={`${percent(c.fiftyThirtyTwenty.needsPct).toFixed(0)}%`} />
              <Row label="Wants" value={`${percent(c.fiftyThirtyTwenty.wantsPct).toFixed(0)}%`} />
              <Row label="Savings" value={`${percent(c.fiftyThirtyTwenty.savingsPct).toFixed(0)}%`} />
            </div>
          </section>

          <section className="rounded-lg border p-4">
            <h2 className="font-medium">Summary</h2>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h3 className="text-xs uppercase tracking-wider text-gray-500">Per month</h3>
                <div className="mt-2 space-y-2">
                  <Row label="Income (net)" value={formatCurrency(monthlyInput.netIncomeMonthly)} />
                  <Row label="Expenses (total)" value={formatCurrency(c.totalExpensesMonthly)} />
                  <Row label="Debts (EMIs)" value={<span className="text-red-600">{formatCurrency(monthlyInput.debtPaymentsMonthly)}</span>} />
                  <Row label="Savings" value={formatCurrency(c.savingsMonthly)} />
                </div>
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-wider text-gray-500">Per year</h3>
                <div className="mt-2 space-y-2">
                  <Row label="Income (net)" value={formatCurrency(monthlyInput.netIncomeMonthly * 12)} />
                  <Row label="Expenses (total)" value={formatCurrency(c.totalExpensesMonthly * 12)} />
                  <Row label="Debts (EMIs)" value={<span className="text-red-600">{formatCurrency(monthlyInput.debtPaymentsMonthly * 12)}</span>} />
                  <Row label="Savings" value={formatCurrency(c.savingsMonthly * 12)} />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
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

